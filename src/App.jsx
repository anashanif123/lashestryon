import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "./lib/analytics.js";
import StylePicker, { StyleThumb } from "./components/StylePicker.jsx";
import Adjustments from "./components/Adjustments.jsx";
import LashMapEditor from "./components/LashMapEditor.jsx";
import CompareAll from "./components/CompareAll.jsx";
import SendLook from "./components/SendLook.jsx";
import Landing from "./components/Landing.jsx";
import SiteFooter from "./components/SiteFooter.jsx";
import ContactForm from "./components/ContactForm.jsx";
import { analyseEyes } from "./lib/eyeShape.js";
import { LASH_STYLES, DEFAULT_ADJUSTMENTS, LASH_COLORS, accentText, safeStyle, specText } from "./lib/lashStyles.js";
import { getEyes } from "./lib/eyeGeometry.js";
import { drawLashes, drawDebugPoints, drawMapGuide } from "./lib/lashRenderer.js";
import { getLandmarker, preloadLandmarker, detectImage, detectVideoFrame, setVideoMode } from "./lib/faceLandmarker.js";
import { loadLooks, storeLooks } from "./lib/savedLooks.js";
import {
  ACCENT,
  BOOKING_URL,
  DEMO,
  DEMO_CONTACT,
  EMBED,
  SALON_ID,
  SETUP,
  MAX_PHOTO_SIDE,
  ONLY_STYLES,
  SALON_EMAIL,
  SALON_NAME,
  SALON_WHATSAPP,
  START_STYLE,
} from "./config.js";

const CONTACT_PROMPT_KEY = "lash-contact-prompted";
const CONTACT_PROMPT_DELAY = 15000; // 15 seconds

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
    ctx.font = `600 ${Math.round(unit * 2.4)}px Geist, Manrope, Arial, sans-serif`;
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
  ctx.font = `700 ${big}px Geist, Manrope, Arial, sans-serif`;
  ctx.fillText(style.name, pad, source.height + pad);
  ctx.fillStyle = "#6b5562";
  ctx.font = `500 ${small}px Geist, Manrope, Arial, sans-serif`;
  const colour = LASH_COLORS.find((c) => c.id === adj.color)?.label ?? "Black";
  const extra = [colour, accentText(adj), adj.lower ? "bottom lashes" : null]
    .filter(Boolean)
    .join(" · ");
  ctx.fillText(`${specText(style)} · ${extra}`, pad, source.height + pad + big * 1.25, w - pad * 2);
  ctx.textAlign = "right";
  ctx.font = `600 ${small}px Geist, Manrope, Arial, sans-serif`;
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

// Links to the guide pages in the main site's header (not on salon versions).
const SITE_PAGES = [
  ["/", "Lash try-on"],
  ["/nails/", "Nail try-on"],
  ["/lash-map-guide/", "Lash maps"],
  ["/classic-vs-hybrid-vs-volume-lashes/", "Lash types"],
  ["/blog/", "Blog"],
  ["/lash-try-on-for-salons/", "For salons"],
  ["/about/", "About"],
];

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
  const [tab, setTab] = useState("styles"); // styles | map | finish | saved
  const [sendOpen, setSendOpen] = useState(false);
  const [contactOpen, setContactOpen] = useState(false);
  const closeContact = useCallback(() => setContactOpen(false), []);
  const openContact = useCallback(() => {
    try {
      localStorage.setItem(CONTACT_PROMPT_KEY, "1");
    } catch {
      /* ignore */
    }
    setContactOpen(true);
  }, []);
  const [toast, setToast] = useState("");
  // /#contact (linked from the salons page) opens the contact form straight away.
  useEffect(() => {
    if (window.location.hash === "#contact") setContactOpen(true);
  }, []);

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
    track("style_selected", { style: id });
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
    track("photo_added", { method: "camera" });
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
      track("photo_added", { method: "upload" });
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
    setSendOpen(false);
    setTab("styles");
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

  const dropProps = {
    onDragOver: (e) => {
      e.preventDefault();
      setDragOver(true);
    },
    onDragLeave: () => setDragOver(false),
    onDrop: (e) => {
      e.preventDefault();
      setDragOver(false);
      handleFile(e.dataTransfer.files?.[0]);
    },
  };
  const canSendLook = !!(SALON_WHATSAPP || SALON_EMAIL || DEMO);
  const photoReady = mode === "photo" && !!landmarks;

  // Open the contact form by itself once per visitor, after they have looked at the home page for a bit.
  useEffect(() => {
    if (showStage || EMBED || SALON_ID || SETUP || contactOpen) return undefined;
    let seen = false;
    try {
      seen = localStorage.getItem(CONTACT_PROMPT_KEY) === "1";
    } catch {
      seen = false;
    }
    if (seen) return undefined;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(CONTACT_PROMPT_KEY, "1");
      } catch {
        /* private mode: it may show again next visit */
      }
      setContactOpen(true);
    }, CONTACT_PROMPT_DELAY);
    return () => window.clearTimeout(timer);
  }, [showStage, contactOpen]);

  // Close the send sheet or the all-styles view with Escape.
  useEffect(() => {
    if (!sendOpen && !showAll) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      setSendOpen(false);
      setShowAll(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [sendOpen, showAll]);

  useEffect(() => {
    if (tab === "saved" && looks.length === 0) setTab("styles");
  }, [tab, looks.length]);

  // Scale the preview to fill the stage, keeping its shape.
  const stageRef = useRef(null);
  useEffect(() => {
    const box = stageRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return undefined;
    const fit = () => {
      if (!canvas.width || !canvas.height) return;
      const s = Math.min(box.clientWidth / canvas.width, box.clientHeight / canvas.height, 3);
      canvas.style.width = `${Math.floor(canvas.width * s)}px`;
      canvas.style.height = `${Math.floor(canvas.height * s)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    const mo = new MutationObserver(fit);
    mo.observe(canvas, { attributes: true, attributeFilter: ["width", "height"] });
    return () => {
      ro.disconnect();
      mo.disconnect();
    };
  }, [showStage]);

  const notice = (status.type === "error" || status.type === "warn") && (
    <div className={`notice notice-${status.type} notice-row`} role="alert">
      <svg className="notice-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
        <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
        <path d="M12 7.5v5.5M12 16.2v.3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <span>{status.message}</span>
      {status.retry && (
        <button type="button" className="secondary-btn notice-btn" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );

  const progress = (() => {
    const m = /(\d+)%/.exec(status.message || "");
    return m ? Number(m[1]) : null;
  })();

  const salonLabel = SALON_NAME === "Lash Try-On" ? "salon" : SALON_NAME;
  const finishText = [colourLabel, accent, adj.lower ? "Bottom lashes" : null].filter(Boolean).join(" · ");
  const tabs = [
    { id: "styles", label: "Styles" },
    { id: "map", label: "Lash map" },
    { id: "finish", label: "Colour" },
    ...(looks.length ? [{ id: "saved", label: `Saved (${looks.length})` }] : []),
  ];

  const icon = {
    close: <path d="M6 6l12 12M18 6 6 18" />,
    save: <path d="M12 4v11m0 0-4-4m4 4 4-4M5 19h14" />,
    share: <path d="M12 15V4m0 0L8 8m4-4 4 4M6 12v7h12v-7" />,
    photo: (
      <>
        <rect x="3.5" y="5" width="17" height="14" rx="2.5" />
        <path d="m6.5 16 4-4.5 3 3 2-2 2.5 3.5" />
      </>
    ),
    grid: <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />,
    compare: <path d="M12 3v18M8 7H5v10h3m8-10h3v10h-3" />,
    heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" />,
    lock: <path d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z" />,
  };
  const Icon = ({ name, size = 20 }) => (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icon[name]}
    </svg>
  );

  return (
    <div className={`app${EMBED ? " is-embed" : ""}${showStage ? " is-working" : " is-start"}`}>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      {DEMO && !showStage && (
        <div className="demo-banner" role="note">
          <span>Sample try-on made for {SALON_NAME}.</span>{" "}
          <a href={`mailto:${DEMO_CONTACT}?subject=${encodeURIComponent(`Lash try-on for ${SALON_NAME}`)}`}>
            Get it for your salon
          </a>
        </div>
      )}
      {!showStage && (
        <header className="topbar">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="40" height="40"><path fill="currentColor" d="M5.21 16.22 4.93 16.43 4.64 16.62 4.37 16.80 4.09 16.97 3.83 17.12 3.57 17.26 3.32 17.37 3.07 17.46 2.84 17.53 2.61 17.58 2.38 17.60 2.20 17.60 2.41 17.71 2.65 17.78 2.91 17.81 3.19 17.82 3.48 17.79 3.79 17.74 4.11 17.67 4.43 17.58 4.76 17.47 5.10 17.34 5.44 17.20ZM6.66 17.45 6.37 17.74 6.09 18.02 5.81 18.27 5.54 18.51 5.28 18.72 5.02 18.90 4.77 19.06 4.54 19.18 4.30 19.28 4.08 19.34 3.86 19.36 3.68 19.35 3.89 19.45 4.13 19.50 4.40 19.51 4.68 19.48 4.98 19.40 5.30 19.29 5.62 19.14 5.95 18.97 6.28 18.77 6.62 18.55 6.96 18.31ZM7.87 18.22 7.59 18.61 7.32 18.98 7.05 19.31 6.79 19.62 6.54 19.90 6.29 20.14 6.06 20.34 5.84 20.51 5.63 20.63 5.42 20.70 5.22 20.74 5.04 20.72 5.24 20.83 5.48 20.88 5.75 20.87 6.04 20.80 6.34 20.68 6.65 20.51 6.98 20.30 7.30 20.05 7.64 19.76 7.98 19.45 8.33 19.11ZM9.45 19.00 9.21 19.51 8.97 19.98 8.74 20.42 8.52 20.83 8.31 21.19 8.10 21.50 7.91 21.76 7.73 21.97 7.57 22.12 7.41 22.21 7.24 22.26 7.09 22.24 7.26 22.36 7.48 22.40 7.74 22.36 8.00 22.24 8.28 22.05 8.57 21.81 8.86 21.51 9.16 21.16 9.47 20.77 9.78 20.35 10.10 19.88ZM11.27 19.63 11.13 20.19 11.00 20.72 10.87 21.20 10.75 21.65 10.63 22.04 10.52 22.38 10.42 22.67 10.33 22.89 10.26 23.04 10.20 23.14 10.13 23.19 10.03 23.17 10.12 23.30 10.30 23.32 10.49 23.25 10.68 23.09 10.88 22.86 11.08 22.58 11.28 22.24 11.49 21.84 11.70 21.40 11.92 20.92 12.14 20.40ZM12.67 19.95 12.60 20.61 12.54 21.22 12.48 21.79 12.43 22.31 12.38 22.77 12.33 23.17 12.30 23.50 12.27 23.76 12.25 23.93 12.26 24.01 12.29 24.06 12.21 24.04 12.24 24.17 12.42 24.18 12.56 24.06 12.69 23.86 12.83 23.59 12.97 23.25 13.11 22.84 13.26 22.37 13.41 21.85 13.56 21.28 13.71 20.67ZM14.61 20.18 14.66 20.93 14.72 21.65 14.78 22.30 14.84 22.90 14.90 23.44 14.97 23.90 15.03 24.28 15.10 24.59 15.18 24.80 15.26 24.92 15.42 24.91 15.40 24.81 15.33 24.85 15.45 24.83 15.48 24.72 15.51 24.50 15.53 24.18 15.56 23.79 15.58 23.31 15.61 22.76 15.63 22.16 15.66 21.49 15.69 20.77ZM16.22 20.19 16.40 21.00 16.58 21.77 16.77 22.48 16.95 23.12 17.13 23.70 17.31 24.20 17.49 24.61 17.67 24.93 17.86 25.16 18.05 25.28 18.24 25.24 18.31 25.11 18.18 25.15 18.14 25.09 18.08 24.95 18.01 24.71 17.93 24.37 17.84 23.94 17.75 23.43 17.65 22.84 17.56 22.17 17.46 21.45 17.36 20.67ZM18.07 20.01 18.38 20.74 18.69 21.41 18.99 22.04 19.30 22.61 19.61 23.12 19.91 23.56 20.21 23.92 20.50 24.20 20.79 24.38 21.08 24.45 21.33 24.39 21.47 24.26 21.26 24.29 21.10 24.22 20.94 24.07 20.77 23.85 20.59 23.54 20.40 23.15 20.20 22.69 20.00 22.15 19.79 21.56 19.57 20.91 19.36 20.21ZM19.92 19.61 20.47 20.46 21.01 21.26 21.55 22.00 22.09 22.67 22.62 23.26 23.14 23.77 23.65 24.18 24.15 24.49 24.64 24.68 25.09 24.75 25.51 24.67 25.79 24.52 25.41 24.57 25.05 24.51 24.68 24.34 24.31 24.06 23.92 23.69 23.51 23.23 23.09 22.68 22.66 22.04 22.22 21.34 21.77 20.56 21.32 19.73ZM21.85 18.92 22.62 19.77 23.40 20.56 24.17 21.30 24.93 21.96 25.68 22.55 26.42 23.04 27.14 23.44 27.84 23.74 28.51 23.91 29.15 23.96 29.74 23.88 30.18 23.71 29.62 23.80 29.04 23.76 28.46 23.60 27.86 23.34 27.23 22.97 26.59 22.51 25.93 21.95 25.26 21.31 24.57 20.60 23.88 19.82 23.18 18.98ZM23.51 18.14 24.41 18.83 25.32 19.46 26.22 20.05 27.11 20.58 27.99 21.03 28.85 21.42 29.70 21.72 30.52 21.92 31.31 22.03 32.06 22.02 32.76 21.91 33.28 21.72 32.61 21.81 31.92 21.79 31.21 21.67 30.48 21.45 29.73 21.14 28.97 20.75 28.18 20.29 27.39 19.76 26.58 19.16 25.76 18.51 24.94 17.81ZM25.24 16.94 26.18 17.43 27.12 17.89 28.04 18.31 28.95 18.68 29.85 19.00 30.71 19.26 31.55 19.46 32.36 19.58 33.13 19.63 33.86 19.60 34.53 19.47 35.03 19.30 34.39 19.41 33.71 19.43 33.00 19.37 32.26 19.23 31.49 19.02 30.69 18.75 29.87 18.41 29.03 18.03 28.17 17.59 27.29 17.11 26.41 16.60ZM26.51 15.92 27.62 16.30 28.72 16.65 29.80 16.98 30.86 17.26 31.90 17.49 32.90 17.68 33.87 17.80 34.79 17.87 35.67 17.86 36.49 17.78 37.25 17.61 37.80 17.41 37.08 17.54 36.31 17.59 35.50 17.57 34.65 17.48 33.75 17.32 32.82 17.10 31.85 16.83 30.86 16.52 29.83 16.16 28.79 15.76 27.73 15.33ZM4.62 15.90 5.95 17.39 7.55 18.60 9.33 19.56 11.25 20.24 13.27 20.66 15.35 20.79 17.45 20.64 19.52 20.20 21.54 19.47 23.45 18.46 25.22 17.16 26.79 15.57 26.46 15.43 24.72 16.72 22.90 17.75 21.03 18.54 19.11 19.10 17.17 19.43 15.22 19.55 13.30 19.45 11.41 19.13 9.58 18.61 7.83 17.87 6.17 16.91Z"/></svg>
            </span>
            <div>
              <div className="brand-name">{SALON_NAME}</div>
              {!EMBED && <div className="brand-sub">Virtual lash try-on</div>}
            </div>
          </div>
          {!EMBED && SALON_NAME === "Lash Try-On" && !SALON_ID && (
            <>
              <nav className="site-nav" aria-label="Main">
                {SITE_PAGES.map(([href, label]) => (
                  <a key={href} href={href} aria-current={href === "/" ? "page" : undefined}>
                    {label}
                  </a>
                ))}
              </nav>
              <details className="nav-menu">
                <summary aria-label="Open menu">
                  <span />
                  <span />
                  <span />
                </summary>
                <nav className="nav-menu-panel" aria-label="Main">
                  {SITE_PAGES.map(([href, label]) => (
                    <a key={href} href={href} aria-current={href === "/" ? "page" : undefined}>
                      {label}
                    </a>
                  ))}
                </nav>
              </details>
            </>
          )}
          {!EMBED && (
            <button type="button" className="ghost-btn btn-sm top-contact" onClick={openContact}>
              Contact
            </button>
          )}
        </header>
      )}

      <main id="main" tabIndex={-1}>
        {!showStage ? (
          <Landing
            styles={styles}
            salonName={SALON_NAME}
            notice={notice}
            onUpload={chooseFile}
            onCamera={startCamera}
            onPickStyle={(id) => {
              chooseStyle(id);
              chooseFile();
            }}
            dropProps={dropProps}
            dragOver={dragOver}
          />
        ) : (
          <div className="studio">
            <section className="studio-stage" aria-label="Your try-on" {...dropProps}>
              <div className="stage-top">
                <button type="button" className="icon-btn glass" onClick={reset} aria-label="Start again">
                  <Icon name="close" />
                </button>
                {photoReady ? (
                  <div className="segmented glass" role="group" aria-label="View">
                    {VIEWS.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        className={view === v.id ? "is-active" : ""}
                        aria-pressed={view === v.id}
                        onClick={() => setView(v.id)}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="stage-title">{mode === "camera" ? "Live camera" : SALON_NAME}</span>
                )}
                <div className="stage-top-actions">
                  {photoReady && canShareFiles && (
                    <button type="button" className="icon-btn glass" onClick={share} aria-label="Share image">
                      <Icon name="share" />
                    </button>
                  )}
                  {photoReady && (
                    <button type="button" className="icon-btn glass" onClick={download} aria-label="Save image">
                      <Icon name="save" />
                    </button>
                  )}
                </div>
              </div>

              <div className="stage" ref={stageRef}>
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
                {smallFace && !busy && (
                  <p className="stage-note" role="note">
                    Tip: a closer selfie looks more realistic
                  </p>
                )}
                {busy && (
                  <div className="overlay" role="status" aria-live="polite">
                    <div className="overlay-card">
                      <span className="loader-eye" aria-hidden="true" />
                      <span className="overlay-text">{status.message.replace(/\s*\d+%$/, "")}</span>
                      <span className="progress" aria-hidden="true">
                        <span
                          className={`progress-bar${progress == null ? " is-indeterminate" : ""}`}
                          style={progress == null ? undefined : { transform: `scaleX(${progress / 100})` }}
                        />
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {hasResult && !busy && (
                <div className={`stage-bottom${mode === "camera" ? " is-camera" : ""}`}>
                  {mode === "camera" ? (
                    <>
                      <span aria-hidden="true" />
                      <button type="button" className="shutter" onClick={takePhoto} disabled={busy} aria-label="Take photo">
                        <span aria-hidden="true" />
                      </button>
                    </>
                  ) : compare ? (
                    <label className="glass split-control" htmlFor="opt-split">
                      <span className="sr-only">Before and after split</span>
                      <span className="split-label">Before</span>
                      <input
                        id="opt-split"
                        type="range"
                        min="0.02"
                        max="0.98"
                        step="0.01"
                        value={split}
                        onChange={(e) => setSplit(Number(e.target.value))}
                      />
                      <span className="split-label">After</span>
                    </label>
                  ) : (
                    <span className="stage-style glass">
                      <span className="stage-style-dot" aria-hidden="true" />
                      {style.name}
                    </span>
                  )}
                  <button
                    type="button"
                    className={`icon-btn glass${compare ? " is-active" : ""}`}
                    aria-pressed={compare}
                    aria-label="Before and after"
                    title="Before / after"
                    onClick={() => setCompare((v) => !v)}
                  >
                    <Icon name="compare" />
                  </button>
                </div>
              )}

            </section>

            <aside className="sheet" aria-label="Customise your look">
              <div className="sheet-grip" aria-hidden="true" />
              {notice}

              <div className="sheet-head">
                <div className="sheet-title">
                  <span className="sheet-kicker">{SALON_NAME} · your look</span>
                  <span className="sheet-name">{style.name}</span>
                  <span className="sheet-spec">
                    {specText(style)}
                    {finishText ? ` · ${finishText}` : ""}
                  </span>
                </div>
                <div className="sheet-head-actions">
                  {mode !== "camera" && (
                    <button type="button" className="icon-btn soft" onClick={chooseFile} aria-label="Try another photo" title="New photo">
                      <Icon name="photo" />
                    </button>
                  )}
                  {photoReady && (
                    <button type="button" className="icon-btn soft" onClick={saveLook} aria-label="Save this look" title="Save look">
                      <Icon name="heart" />
                    </button>
                  )}
                </div>
              </div>

              <div className="tabs" role="tablist" aria-label="Edit">
                {tabs.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    role="tab"
                    id={`tab-${t.id}`}
                    aria-selected={tab === t.id}
                    aria-controls="sheet-panel"
                    className={tab === t.id ? "is-active" : ""}
                    onClick={() => setTab(t.id)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div className="sheet-body" id="sheet-panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
                {tab === "styles" && (
                  <>
                    <StylePicker styles={styles} value={styleId} onChange={chooseStyle} recommended={recommended} />
                    {analysis && (
                      <div className="shape-strip">
                        <span className="shape-strip-label">Your eyes</span>
                        <span className="shape-tags">
                          <span>{LABELS[analysis.shape]}</span>
                          <span>{LABELS[analysis.tilt]}</span>
                          <span>{LABELS[analysis.spacing]}</span>
                        </span>
                      </div>
                    )}
                    {photoReady && (
                      <button type="button" className="secondary-btn all-btn" onClick={() => setShowAll(true)}>
                        <Icon name="grid" size={18} />
                        See every style on you
                      </button>
                    )}
                  </>
                )}

                {tab === "map" && (
                  <>
                    <p className="section-note">
                      Lengths in mm at the five points lash artists map, from the inner to the outer corner.
                    </p>
                    <div className="toggles">
                      <label className="switch" htmlFor="opt-guide">
                        <input id="opt-guide" type="checkbox" checked={guide} onChange={(e) => setGuide(e.target.checked)} />
                        <span className="switch-track" aria-hidden="true" />
                        <span>Show map on photo</span>
                      </label>
                      {!EMBED && (
                        <label className="switch" htmlFor="opt-points">
                          <input
                            id="opt-points"
                            type="checkbox"
                            checked={showPoints}
                            onChange={(e) => setShowPoints(e.target.checked)}
                          />
                          <span className="switch-track" aria-hidden="true" />
                          <span>Eye points</span>
                        </label>
                      )}
                    </div>
                    <LashMapEditor
                      style={style}
                      changed={!!custom}
                      onChange={(patch) => setCustom((c) => ({ ...(c || {}), ...patch }))}
                      onReset={() => setCustom(null)}
                    />
                  </>
                )}

                {tab === "finish" && (
                  <>
                    <Adjustments value={adj} onChange={setAdj} />
                    <button type="button" className="link-btn" onClick={() => setAdj(DEFAULT_ADJUSTMENTS)}>
                      Reset colour &amp; finish
                    </button>
                  </>
                )}

                {tab === "saved" && (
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
                )}

                <p className="sheet-foot">
                  <Icon name="lock" size={13} />
                  Your photo stays on this device. Preview only: your lash artist tailors the final set to your natural
                  lashes.
                </p>
              </div>

              {(bookHref || canSendLook) && (
                <div className="sheet-cta">
                  {bookHref ? (
                    <a className="primary-btn btn-lg" href={bookHref} target="_blank" rel="noreferrer">
                      Book {style.baseName} lashes
                    </a>
                  ) : (
                    <button type="button" className="primary-btn btn-lg" onClick={() => setSendOpen(true)}>
                      Send this look to {salonLabel}
                    </button>
                  )}
                  {bookHref && canSendLook && (
                    <button type="button" className="secondary-btn" onClick={() => setSendOpen(true)}>
                      Send
                    </button>
                  )}
                </div>
              )}
            </aside>

            {showAll && photoReady && (
              <div className="takeover" role="dialog" aria-modal="true" aria-label="All styles on you">
                <div className="takeover-head">
                  <div>
                    <h2 className="section-title">Every style on you</h2>
                    <p>Tap one to keep it.</p>
                  </div>
                  <button type="button" className="icon-btn soft" onClick={() => setShowAll(false)} aria-label="Close">
                    <Icon name="close" />
                  </button>
                </div>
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
              </div>
            )}

            {sendOpen && (
              <div className="modal" role="presentation" onClick={(e) => e.target === e.currentTarget && setSendOpen(false)}>
                <div data-lenis-prevent className="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="send-look-title">
                  <button type="button" className="icon-btn soft modal-close" onClick={() => setSendOpen(false)} aria-label="Close">
                    <Icon name="close" />
                  </button>
                  <div className="modal-look">
                    <span className="sheet-kicker">Your look</span>
                    <span className="sheet-name">{style.name}</span>
                    <span className="sheet-spec">{specText(style)}</span>
                  </div>
                  <SendLook style={style} finish={finishText} hasPhoto={photoReady} onSaveImage={download} />
                </div>
              </div>
            )}
          </div>
        )}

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
      </main>

      {!showStage && !EMBED && (
        <SiteFooter name={SALON_NAME} onContact={openContact} />
      )}

      <ContactForm open={contactOpen} onClose={closeContact} />

      {toast && (
        <div className="toast" role="status">
          {toast}
        </div>
      )}
    </div>
  );
}
