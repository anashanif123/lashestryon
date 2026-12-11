import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import StylePicker, { StyleThumb } from "./components/StylePicker.jsx";
import Adjustments from "./components/Adjustments.jsx";
import LashMapEditor from "./components/LashMapEditor.jsx";
import CompareAll from "./components/CompareAll.jsx";
import SendLook from "./components/SendLook.jsx";
import SalonProof from "./components/SalonProof.jsx";
import { analyseEyes } from "./lib/eyeShape.js";
import { LASH_STYLES, DEFAULT_ADJUSTMENTS, LASH_COLORS, accentText, safeStyle, specText } from "./lib/lashStyles.js";
import { getEyes } from "./lib/eyeGeometry.js";
import { drawLashes, drawDebugPoints, drawMapGuide } from "./lib/lashRenderer.js";
import { getLandmarker, preloadLandmarker, detectImage, detectVideoFrame, setVideoMode } from "./lib/faceLandmarker.js";
import { loadLooks, storeLooks } from "./lib/savedLooks.js";
import { ACCENT, BOOKING_URL, DEMO, DEMO_CONTACT, EMBED, MAX_PHOTO_SIDE, ONLY_STYLES, SALON_NAME, START_STYLE } from "./config.js";

// ---------- drawing helpers ----------

// view = the part of the image shown on the canvas ({ x, y, w, h } in image pixels, plus scale).
function drawScene(ctx, source, w, h, landmarks, opts, view = { x: 0, y: 0, w, h, scale: 1 }) {
  const { style, adj, compare, split, showPoints, guide, mirror } = opts;
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  const toView = () => ctx.setTransform(view.scale, 0, 0, view.scale, -view.x * view.scale, -view.y * view.scale);

  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, cw, ch);

  // The photo or camera frame
  ctx.save();
  toView();
  if (mirror) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, w, h);
  ctx.restore();

  // Lashes (only on the "after" side when comparing)
  const eyes = getEyes(landmarks, w, h);
  if (eyes) {
    ctx.save();
    if (compare) {
      ctx.beginPath();
      ctx.rect(split * cw, 0, cw - split * cw, ch);
      ctx.clip();
    }
    toView();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    drawLashes(ctx, eyes, style, adj);
    if (guide) drawMapGuide(ctx, eyes, style);
    if (showPoints) drawDebugPoints(ctx, landmarks, w, h);
    ctx.restore();
  }

  // Before / after divider (drawn in canvas pixels)
  if (compare) {
    const x = split * cw;
    const unit = Math.max(cw, ch) / 100;
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = Math.max(2, unit * 0.35);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, ch);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.95)";
    ctx.beginPath();
    ctx.arc(x, ch / 2, unit * 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = `600 ${Math.round(unit * 2.4)}px Manrope, Arial, sans-serif`;
    ctx.textBaseline = "top";
    const pad = unit * 1.6;
    const label = (text, lx, align) => {
      ctx.textAlign = align;
      ctx.fillStyle = "rgba(20,12,16,0.55)";
      const tw = ctx.measureText(text).width;
      const bx = align === "left" ? lx : lx - tw;
      ctx.fillRect(bx - unit * 0.8, pad - unit * 0.6, tw + unit * 1.6, unit * 3.6);
      ctx.fillStyle = "#fff";
      ctx.fillText(text, lx, pad);
    };
    if (x > unit * 14) label("Before", x - pad, "right");
    if (cw - x > unit * 14) label("After", x + pad, "left");
    ctx.restore();
  }
}

// Area around the face, so the lashes are big enough to judge.
function faceView(landmarks, w, h) {
  const xs = landmarks.map((p) => p.x * w);
  const ys = landmarks.map((p) => p.y * h);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const fw = maxX - minX;
  const fh = maxY - minY;
  const x = Math.max(0, minX - fw * 0.25);
  const y = Math.max(0, minY - fh * 0.3);
  const vw = Math.min(w, maxX + fw * 0.25) - x;
  const vh = Math.min(h, maxY + fh * 0.15) - y;
  const scale = Math.min(2.5, Math.max(1, 1000 / vw));
  return { x, y, w: vw, h: vh, scale };
}

// Close-up on both eyes and brows: the best view for judging lashes, especially on phones.
const EYE_AREA = [33, 133, 159, 145, 263, 362, 386, 374, 70, 105, 107, 300, 334, 336, 7, 249];
function eyesView(landmarks, w, h) {
  const xs = EYE_AREA.map((i) => landmarks[i].x * w);
  const ys = EYE_AREA.map((i) => landmarks[i].y * h);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const span = maxX - minX;
  const x = Math.max(0, minX - span * 0.12);
  const y = Math.max(0, minY - span * 0.1);
  const vw = Math.min(w, maxX + span * 0.12) - x;
  const vh = Math.min(h, maxY + span * 0.16) - y;
  const scale = Math.min(4, Math.max(1, 1100 / vw));
  return { x, y, w: vw, h: vh, scale };
}

const VIEWS = [
  { id: "eyes", label: "Eyes" },
  { id: "face", label: "Face" },
  { id: "photo", label: "Whole photo" },
];

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image."));
    img.src = url;
  });
}

function toScaledCanvas(source, sw, sh, maxSide, mirror = false) {
  const scale = Math.min(1, maxSide / Math.max(sw, sh));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(sw * scale);
  canvas.height = Math.round(sh * scale);
  const ctx = canvas.getContext("2d");
  if (mirror) {
    ctx.translate(canvas.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// The current picture plus a footer with the style and lash map, for saving or sharing.
function exportCanvas(source, style, adj) {
  const w = source.width;
  const footer = Math.max(70, Math.round(w * 0.1));
  const out = document.createElement("canvas");
  out.width = w;
  out.height = source.height + footer;
  const ctx = out.getContext("2d");
  ctx.drawImage(source, 0, 0);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, source.height, w, footer);
  const pad = footer * 0.22;
  const big = Math.round(footer * 0.28);
  const small = Math.round(footer * 0.19);
  ctx.textBaseline = "top";
  ctx.fillStyle = "#2a1a24";
  ctx.font = `700 ${big}px Manrope, Arial, sans-serif`;
  ctx.fillText(style.name, pad, source.height + pad);
  ctx.fillStyle = "#6b5562";
  ctx.font = `500 ${small}px Manrope, Arial, sans-serif`;
  const colour = LASH_COLORS.find((c) => c.id === adj.color)?.label ?? "Black";
  const extra = [colour, accentText(adj), adj.lower ? "bottom lashes" : null]
    .filter(Boolean)
    .join(" · ");
  ctx.fillText(`${specText(style)} · ${extra}`, pad, source.height + pad + big * 1.25, w - pad * 2);
  ctx.textAlign = "right";
  ctx.font = `600 ${small}px Manrope, Arial, sans-serif`;
  ctx.fillStyle = "#2a1a24";
  ctx.fillText(SALON_NAME, w - pad, source.height + pad + 2, w * 0.4);
  return out;
}

const canShareFiles = (() => {
  try {
    return (
      typeof navigator !== "undefined" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [new File(["x"], "x.png", { type: "image/png" })] })
    );
  } catch {
    return false;
  }
})();

const LABELS = {
  almond: "Almond",
  round: "Round",
  upturned: "Upturned",
  downturned: "Downturned",
  straight: "Straight",
  "close-set": "Close-set",
  "wide-set": "Wide-set",
  balanced: "Balanced spacing",
};

// In-app browsers (Instagram, Facebook, TikTok) are where many salon clients open the link.
const IN_APP = typeof navigator !== "undefined" && /Instagram|FBAN|FBAV|TikTok|musical_ly|Bytedance/i.test(navigator.userAgent);

function loadErrorMessage(err) {
  const openElsewhere = IN_APP
    ? " Tip: tap the ··· menu and choose Open in browser."
    : "";
  if (err?.code === "no-webgl") {
    return `This browser has graphics (WebGL) turned off, and the try-on needs it. Open this page in Safari or Chrome, or turn on hardware acceleration in the browser settings.${openElsewhere}`;
  }
  if (err?.code === "network") {
    return `Couldn't download the face model. Check your internet connection and try again.${openElsewhere}`;
  }
  return `The face model couldn't start in this browser. Try again, or open this page in Safari or Chrome.${openElsewhere}`;
}

const loadingText = (p) => (p > 0 && p < 1 ? `Loading face model… ${Math.round(p * 100)}%` : "Loading face model…");

// ---------- app ----------

export default function App() {
  const styles = useMemo(() => {
    const only = LASH_STYLES.filter((s) => ONLY_STYLES.includes(s.id));
    return only.length ? only : LASH_STYLES;
  }, []);
  const firstStyle = styles.find((s) => s.id === START_STYLE)?.id ?? styles[0].id;

  const [mode, setMode] = useState("start"); // start | photo | camera
  const [status, setStatus] = useState({ type: "idle", message: "" });
  const [photo, setPhoto] = useState(null);
  const [landmarks, setLandmarks] = useState(null);
  const [styleId, setStyleId] = useState(firstStyle);
  const [custom, setCustom] = useState(null); // lash map changes on top of the chosen style
  const [adj, setAdj] = useState(DEFAULT_ADJUSTMENTS);
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState(0.5);
  const [showPoints, setShowPoints] = useState(false);
  const [showAll, setShowAll] = useState(false);
  // Phones show the eyes close up by default; bigger screens show the face.
  const [view, setView] = useState(() => (typeof window !== "undefined" && window.innerWidth < 700 ? "eyes" : "face"));
  const [guide, setGuide] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [looks, setLooks] = useState(() => loadLooks());
  const [toast, setToast] = useState("");

  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const fileRef = useRef(null);
  const streamRef = useRef(null);
  const rafRef = useRef(0);
  const lastVideoTime = useRef(-1);
  const lastLandmarks = useRef(null);
  const dragging = useRef(false);
  const toastTimer = useRef(0);

  const baseStyle = styles.find((s) => s.id === styleId) ?? styles[0];
  // safeStyle keeps thickness and fan size a safe pair (also for looks saved earlier).
  const style = useMemo(
    () =>
      safeStyle({
        ...baseStyle,
        ...(custom || {}),
        baseName: baseStyle.name,
        name: custom ? `${baseStyle.name} (custom)` : baseStyle.name,
      }),
    [baseStyle, custom]
  );

  // Salon brand colour from the link
  useEffect(() => {
    if (!ACCENT) return;
    const root = document.documentElement;
    root.style.setProperty("--accent", ACCENT);
    root.style.setProperty("--accent-soft", `${ACCENT}1f`);
    root.style.setProperty("--accent-hover", ACCENT);
  }, []);

  function notify(message) {
    setToast(message);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 2600);
  }

  function chooseStyle(id) {
    setStyleId(id);
    setCustom(null);
  }

  // Eye shape and suggested styles (photos only).
  const analysis = useMemo(
    () => (mode === "photo" && photo && landmarks ? analyseEyes(landmarks, photo.width, photo.height) : null),
    [mode, photo, landmarks]
  );
  const recommended = (analysis?.recommended ?? []).filter((id) => styles.some((s) => s.id === id));
  const styleName = (id) => styles.find((s) => s.id === id)?.name ?? id;

  // Warn when the face is too small in the photo for a detailed preview.
  const smallFace = useMemo(() => {
    if (mode !== "photo" || !photo || !landmarks) return false;
    const eyes = getEyes(landmarks, photo.width, photo.height);
    return eyes ? Math.min(eyes[0].width, eyes[1].width) < 40 : false;
  }, [mode, photo, landmarks]);

  // The camera loop reads the latest settings from here without restarting.
  const live = useRef({});
  live.current = { style, adj, compare, split, showPoints, guide };

  // ---------- camera ----------

  const stopCamera = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    lastLandmarks.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }, []);

  useEffect(() => stopCamera, [stopCamera]);

  const cameraLoop = useCallback(() => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !streamRef.current) return;
    if (video.readyState >= 2 && video.videoWidth) {
      const w = video.videoWidth;
      const h = video.videoHeight;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      if (video.currentTime !== lastVideoTime.current) {
        lastVideoTime.current = video.currentTime;
        const fresh = detectVideoFrame(video, performance.now());
        const prev = lastLandmarks.current;
        // Light smoothing so lashes don't shake with tiny detection jitter.
        lastLandmarks.current =
          fresh && prev && prev.length === fresh.length
            ? fresh.map((p, i) => ({ x: prev[i].x * 0.35 + p.x * 0.65, y: prev[i].y * 0.35 + p.y * 0.65, z: p.z }))
            : fresh;
      }
      drawScene(canvas.getContext("2d"), video, w, h, lastLandmarks.current, { ...live.current, mirror: true });
    }
    rafRef.current = requestAnimationFrame(cameraLoop);
  }, []);

  async function startCamera() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setStatus({ type: "error", message: "This browser can't open the camera. Upload a photo instead." });
      return;
    }
    stopCamera();
    setPhoto(null);
    setLandmarks(null);
    setShowAll(false);
    setMode("camera");
    setStatus({ type: "loading", message: loadingText(0) });
    let modelReady = false;
    try {
      await getLandmarker((p) => setStatus({ type: "loading", message: loadingText(p) }));
      modelReady = true;
      await setVideoMode();
      setStatus({ type: "loading", message: "Opening camera…" });
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      const video = videoRef.current;
      video.srcObject = stream;
      await video.play();
      lastVideoTime.current = -1;
      setStatus({ type: "ready", message: "" });
      rafRef.current = requestAnimationFrame(cameraLoop);
    } catch (err) {
      stopCamera();
      setMode("start");
      const blocked = err?.name === "NotAllowedError" || err?.name === "SecurityError";
      setStatus({
        type: "error",
        retry: blocked ? null : "camera",
        message: blocked
          ? "Camera access was blocked. Allow the camera in your browser settings, or upload a photo instead."
          : modelReady
            ? "Couldn't start the camera. Check that no other app is using it, or upload a photo instead."
            : loadErrorMessage(err),
      });
    }
  }

  function takePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    // Keep the mirrored selfie view the person was looking at.
    const canvas = toScaledCanvas(video, video.videoWidth, video.videoHeight, MAX_PHOTO_SIDE, true);
    stopCamera();
    setMode("photo");
    setPhoto(canvas);
    analyse(canvas);
  }

  // ---------- photo ----------

  async function analyse(canvas) {
    setLandmarks(null);
    setShowAll(false);
    setStatus({ type: "loading", message: loadingText(0) });
    try {
      await getLandmarker((p) => setStatus({ type: "loading", message: loadingText(p) }));
      setStatus({ type: "loading", message: "Finding your eyes…" });
      const lm = await detectImage(canvas);
      setLandmarks(lm);
      setStatus(
        lm
          ? { type: "ready", message: "" }
          : {
              type: "warn",
              message: "We couldn't find a face. Try a clear, front-facing photo with your eyes open and good light.",
            }
      );
    } catch (err) {
      setStatus({ type: "error", retry: "photo", message: loadErrorMessage(err) });
    }
  }

  function retry() {
    if (status.retry === "camera") startCamera();
    else if (status.retry === "photo" && photo) analyse(photo);
  }

  function chooseFile() {
    preloadLandmarker(); // start the model download while the client picks a photo
    fileRef.current?.click();
  }

  async function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "That file isn't an image. Choose a JPG or PNG photo." });
      return;
    }
    stopCamera();
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const canvas = toScaledCanvas(img, img.naturalWidth, img.naturalHeight, MAX_PHOTO_SIDE);
      setMode("photo");
      setPhoto(canvas);
      await analyse(canvas);
    } catch {
      setStatus({
        type: "error",
        message: "Couldn't open that photo. If it's a HEIC photo from an iPhone, try a screenshot or JPG instead.",
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Dev only: lets automated tests read the detected points.
  useEffect(() => {
    if (import.meta.env.DEV) window.__lashDebug = { landmarks, photo };
  }, [landmarks, photo]);

  // Redraw the photo whenever a setting changes.
  useEffect(() => {
    if (mode !== "photo" || !photo || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const area =
      view !== "photo" && landmarks
        ? (view === "eyes" ? eyesView : faceView)(landmarks, photo.width, photo.height)
        : { x: 0, y: 0, w: photo.width, h: photo.height, scale: 1 };
    canvas.width = Math.round(area.w * area.scale);
    canvas.height = Math.round(area.h * area.scale);
    drawScene(
      canvas.getContext("2d"),
      photo,
      photo.width,
      photo.height,
      landmarks,
      { style, adj, compare, split, showPoints, guide, mirror: false },
      area
    );
  }, [mode, photo, landmarks, style, adj, compare, split, showPoints, guide, view, showAll]);

  // ---------- compare slider by dragging on the image ----------

  function splitFromEvent(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    setSplit(Math.min(Math.max(x, 0.02), 0.98));
  }

  // ---------- save, share, looks ----------

  function currentExport() {
    return exportCanvas(canvasRef.current, style, adj);
  }

  function download() {
    currentExport().toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `lash-try-on-${style.id}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      notify("Image saved");
    }, "image/png");
  }

  function share() {
    currentExport().toBlob(async (blob) => {
      if (!blob) return;
      const file = new File([blob], `lash-try-on-${style.id}.png`, { type: "image/png" });
      try {
        await navigator.share({
          files: [file],
          title: `${style.name} lashes`,
          text: `My ${style.name} lash try-on: ${specText(style)}`,
        });
      } catch (err) {
        if (err?.name !== "AbortError") notify("Sharing isn't available here. Use Save image instead.");
      }
    }, "image/png");
  }

  function saveLook() {
    const look = {
      id: `${Date.now()}`,
      name: style.name,
      styleId,
      custom,
      adj,
      spec: specText(style),
    };
    const next = [look, ...looks.filter((l) => !(l.spec === look.spec && l.styleId === look.styleId))].slice(0, 20);
    setLooks(next);
    const kept = storeLooks(next);
    notify(kept ? "Look saved on this device" : "Look saved until you close this page");
  }

  function applyLook(look) {
    setStyleId(styles.some((s) => s.id === look.styleId) ? look.styleId : styles[0].id);
    setCustom(look.custom || null);
    setAdj({ ...DEFAULT_ADJUSTMENTS, ...look.adj });
    setShowAll(false);
  }

  function removeLook(id) {
    const next = looks.filter((l) => l.id !== id);
    setLooks(next);
    storeLooks(next);
  }

  function reset() {
    stopCamera();
    setMode("start");
    setPhoto(null);
    setLandmarks(null);
    setShowAll(false);
    setCompare(false);
    setStatus({ type: "idle", message: "" });
  }

  const bookHref = BOOKING_URL
    ? `${BOOKING_URL}${BOOKING_URL.includes("?") ? "&" : "?"}style=${encodeURIComponent(style.name)}`
    : null;
  const showStage = mode !== "start";
  const busy = status.type === "loading";
  const hasResult = (mode === "photo" && !!landmarks) || mode === "camera";
  const colourLabel = LASH_COLORS.find((c) => c.id === adj.color)?.label;
  const accent = accentText(adj);

  return (
    <div className={`app${EMBED ? " is-embed" : ""}`}>
      {DEMO && (
        <div className="demo-banner" role="note">
          Sample try-on made for {SALON_NAME}. Want it on your website or Instagram?{" "}
          <a href={`mailto:${DEMO_CONTACT}?subject=${encodeURIComponent(`Lash try-on for ${SALON_NAME}`)}`}>Get in touch</a>
        </div>
      )}
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true" />
          <div>
            <div className="brand-name">{SALON_NAME}</div>
            {!EMBED && <div className="brand-sub">Virtual lash try-on</div>}
          </div>
        </div>
        {showStage && (
          <button type="button" className="ghost-btn" onClick={reset}>
            Start again
          </button>
        )}
      </header>

      <main className="layout">
        <section className={`stage-col${showAll ? " is-grid" : ""}`}>
          {!showStage ? (
            <div
              className={`dropzone${dragOver ? " is-over" : ""}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                handleFile(e.dataTransfer.files?.[0]);
              }}
            >
              <h1>See your lashes before you book</h1>
              <p>
                Upload a front-facing photo or use your camera. Try {styles.length} styles in real millimetres, fine-tune
                the lash map, and save the look for your appointment.
              </p>
              <div className="cta-row">
                <button type="button" className="primary-btn" onClick={chooseFile}>
                  Upload a photo
                </button>
                <button type="button" className="secondary-btn" onClick={startCamera}>
                  Use camera
                </button>
              </div>
              <p className="hint">Tip: face the camera, eyes open, good light, no glasses.</p>
            </div>
          ) : (
            <>
              <div className={`stage${showAll ? " is-hidden" : ""}`}>
                <canvas
                  ref={canvasRef}
                  className={`stage-canvas${compare ? " is-comparing" : ""}`}
                  aria-label={`Preview with ${style.name} lashes`}
                  onPointerDown={(e) => {
                    if (!compare) return;
                    dragging.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    splitFromEvent(e);
                  }}
                  onPointerMove={(e) => dragging.current && splitFromEvent(e)}
                  onPointerUp={() => (dragging.current = false)}
                  onPointerCancel={() => (dragging.current = false)}
                />
                {busy && (
                  <div className="overlay">
                    <span className="spinner" aria-hidden="true" />
                    <span>{status.message}</span>
                  </div>
                )}
              </div>
              {showAll && mode === "photo" && photo && landmarks && (
                <CompareAll
                  styles={styles}
                  photo={photo}
                  landmarks={landmarks}
                  adj={adj}
                  activeId={styleId}
                  recommended={recommended}
                  onPick={(id) => {
                    chooseStyle(id);
                    setShowAll(false);
                  }}
                />
              )}
            </>
          )}

          {(status.type === "error" || status.type === "warn") && (
            <div className={`notice notice-${status.type} notice-row`} role="alert">
              <span>{status.message}</span>
              {status.retry && (
                <button type="button" className="secondary-btn notice-btn" onClick={retry}>
                  Try again
                </button>
              )}
            </div>
          )}
          {smallFace && (
            <p className="notice notice-warn">
              Your face is quite small in this photo. For the most realistic preview, use a closer photo.
            </p>
          )}

          {showStage && hasResult && !showAll && (
            <div className="spec-card">
              <div>
                <div className="spec-name">{style.name}</div>
                <div className="spec-line">{specText(style)}</div>
                <div className="spec-line">
                  {colourLabel}
                  {accent ? ` · ${accent}` : ""}
                  {adj.lower ? " · Bottom lashes" : ""}
                </div>
              </div>
              <div className="spec-actions">
                <button type="button" className="secondary-btn" onClick={saveLook}>
                  ♡ Save look
                </button>
                {bookHref && (
                  <a className="primary-btn spec-book" href={bookHref} target="_blank" rel="noreferrer">
                    Book this look
                  </a>
                )}
              </div>
            </div>
          )}

          {showStage && (
            <div className="stage-tools">
              {mode === "camera" ? (
                <button type="button" className="primary-btn" onClick={takePhoto} disabled={busy}>
                  Take photo
                </button>
              ) : (
                <button type="button" className="secondary-btn" onClick={chooseFile}>
                  Change photo
                </button>
              )}
              {mode === "photo" && landmarks && (
                <button
                  type="button"
                  className={showAll ? "primary-btn" : "secondary-btn"}
                  onClick={() => setShowAll((v) => !v)}
                >
                  {showAll ? "Back to photo" : "See all styles"}
                </button>
              )}
              {mode === "photo" && landmarks && !showAll && (
                <>
                  <button type="button" className="ghost-btn" onClick={download}>
                    Save image
                  </button>
                  {canShareFiles && (
                    <button type="button" className="ghost-btn" onClick={share}>
                      Share
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          {showStage && !showAll && (
            <div className="stage-tools stage-options">
              {mode === "photo" && landmarks && (
                <div className="chip-row view-chips" role="group" aria-label="View">
                  {VIEWS.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      className={`chip${view === v.id ? " is-active" : ""}`}
                      aria-pressed={view === v.id}
                      onClick={() => setView(v.id)}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}
              <label className="check" htmlFor="opt-guide">
                <input id="opt-guide" type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} />
                <span>Mapping guide</span>
              </label>
              <label className="check" htmlFor="opt-compare">
                <input
                  id="opt-compare"
                  type="checkbox"
                  checked={compare}
                  onChange={(e) => setCompare(e.target.checked)}
                />
                <span>Before / after</span>
              </label>
              {!EMBED && (
                <label className="check" htmlFor="opt-points">
                  <input
                    id="opt-points"
                    type="checkbox"
                    checked={showPoints}
                    onChange={(e) => setShowPoints(e.target.checked)}
                  />
                  <span>Eye points</span>
                </label>
              )}
            </div>
          )}

          {compare && showStage && !showAll && (
            <label className="slider compare-slider" htmlFor="opt-split">
              <span className="slider-head">
                <span>Drag to compare</span>
              </span>
              <input
                id="opt-split"
                type="range"
                min="0.02"
                max="0.98"
                step="0.01"
                value={split}
                onChange={(e) => setSplit(Number(e.target.value))}
              />
            </label>
          )}

          <p className="privacy">Your photo stays on this device. Nothing is uploaded.</p>

          {!showStage && <SalonProof />}

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              handleFile(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <video ref={videoRef} playsInline muted hidden />
        </section>

        <aside className="panel">
          {analysis && (
            <div className="shape-card">
              <div className="shape-title">Your eye shape</div>
              <div className="shape-tags">
                <span>{LABELS[analysis.shape]}</span>
                <span>{LABELS[analysis.tilt]}</span>
                <span>{LABELS[analysis.spacing]}</span>
              </div>
              {recommended.length > 0 && (
                <>
                  <p>
                    Suggested for you: <strong>{recommended.map(styleName).join(" or ")}</strong>
                  </p>
                  <button type="button" className="link-btn" onClick={() => chooseStyle(recommended[0])}>
                    Try {styleName(recommended[0])}
                  </button>
                </>
              )}
            </div>
          )}

          <section className="panel-section">
            <h2>
              <span className="step-no">1</span> Choose a style
            </h2>
            <StylePicker styles={styles} value={styleId} onChange={chooseStyle} recommended={recommended} />
          </section>

          <section className="panel-section">
            <h2>
              <span className="step-no">2</span> Lash map
            </h2>
            <p className="section-note">
              Lengths in mm at the 5 points lash artists map: inner corner, where the iris starts, the pupil, where
              the iris ends, and the outer corner. They are found on your own eye; turn on{" "}
              <button type="button" className="inline-link" onClick={() => setGuide(true)}>
                Mapping guide
              </button>{" "}
              to see them on the photo.
            </p>
            <LashMapEditor
              style={style}
              changed={!!custom}
              onChange={(patch) => setCustom((c) => ({ ...(c || {}), ...patch }))}
              onReset={() => setCustom(null)}
            />
          </section>

          <section className="panel-section">
            <h2>
              <span className="step-no">3</span> Colour &amp; finish
            </h2>
            <Adjustments value={adj} onChange={setAdj} />
            <button type="button" className="link-btn" onClick={() => setAdj(DEFAULT_ADJUSTMENTS)}>
              Reset colour &amp; finish
            </button>
          </section>

          <SendLook
            style={style}
            finish={[colourLabel, accent, adj.lower ? "Bottom lashes" : null].filter(Boolean).join(" · ")}
            hasPhoto={mode === "photo" && !!landmarks}
            onSaveImage={download}
          />

          {looks.length > 0 && (
            <section className="panel-section">
              <h2>Saved looks</h2>
              <ul className="looks">
                {looks.map((look) => {
                  const lookStyle = safeStyle({
                    ...(LASH_STYLES.find((s) => s.id === look.styleId) ?? LASH_STYLES[0]),
                    ...(look.custom || {}),
                  });
                  return (
                    <li key={look.id} className="look">
                      <button type="button" className="look-main" onClick={() => applyLook(look)}>
                        <StyleThumb style={lookStyle} adj={{ ...DEFAULT_ADJUSTMENTS, ...look.adj }} width={72} height={40} />
                        <span>
                          <span className="look-name">{look.name}</span>
                          <span className="look-spec">{look.spec}</span>
                        </span>
                      </button>
                      <button
                        type="button"
                        className="look-remove"
                        aria-label={`Remove ${look.name}`}
                        onClick={() => removeLook(look.id)}
                      >
                        ×
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          {bookHref && (
            <a className="book-btn" href={bookHref} target="_blank" rel="noreferrer">
              Book {style.baseName} lashes
            </a>
          )}
          <p className="disclaimer">
            Preview only. Lengths are estimated from your iris size; your lash artist will tailor the final set to your
            natural lashes and eye shape.
          </p>
        </aside>
      </main>

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
