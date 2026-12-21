import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "../lib/analytics.js";
import {
  getHandLandmarker,
  preloadHandLandmarker,
  detectHands,
  setHandVideoMode,
  detectVideoFrame,
} from "../lib/handLandmarker.js";
import { getNails } from "../lib/nailGeometry.js";
import { fitNails, loadNailModel, nailCorrection, blendCorrection, applyCorrection } from "../lib/nailSegmenter.js";
import {
  DEFAULT_LOOK,
  NAIL_DESIGNS,
  NAIL_FINISHES,
  NAIL_LENGTHS,
  NAIL_SHAPES,
  drawHandPoints,
  drawNails,
  lookSwatch,
  nailAt,
} from "../lib/nailRenderer.js";
import { NAIL_COLOR_GROUPS, NAIL_LOOKS, colorName, colorsForSkin } from "../lib/nailPalette.js";
import { readSkinTone } from "../lib/skinTone.js";
import { photoColors } from "../lib/photoColors.js";
import { footerHTML } from "../siteFooter.js";
import { ACCENT, BOOKING_URL, EMBED, MAX_PHOTO_SIDE, SALON_NAME, SALON_WHATSAPP } from "../config.js";

const query = new URLSearchParams(window.location.search);
const DEBUG = query.get("debug") === "1"; // exposes window.__nailDebug for tests
const SHOW_POINTS = query.get("points") === "1"; // draws the 21 hand points
const MAIN_SITE = SALON_NAME === "Lash Try-On";
const BRAND = MAIN_SITE ? "Nail Try-On" : SALON_NAME;
const SAVED_KEY = "nail-tryon-looks";
const FINGER_NAMES = { thumb: "Thumb", index: "Index", middle: "Middle", ring: "Ring", pinky: "Little finger" };
const PER_NAIL = ["color", "color2", "design", "finish"]; // what one nail can change on its own
const SECOND_COLORS = [
  ["Milky white", "#f3efe9"], ["Black", "#141214"], ["Gold", "#c9a14a"], ["Silver", "#bfc3c8"],
  ["Ballet pink", "#f2c4c8"], ["Cherry", "#d0263a"], ["Lilac", "#b9a2d8"], ["Baby blue", "#9cc6ea"],
  ["Espresso", "#3d2620"], ["Sage", "#9bb39a"], ["Hot pink", "#e23d8b"],
].map(([name, hex]) => ({ name, hex }));

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function toScaledCanvas(source, sw, sh, mirror = false) {
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(sw, sh));
  const c = document.createElement("canvas");
  c.width = Math.round(sw * scale);
  c.height = Math.round(sh * scale);
  const ctx = c.getContext("2d");
  if (mirror) {
    ctx.translate(c.width, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, 0, 0, c.width, c.height);
  return c;
}

function loadErrorMessage(err) {
  if (err?.code === "no-webgl") return "This browser has graphics (WebGL) turned off. Try Chrome or Safari, or turn on hardware acceleration.";
  if (err?.code === "network") return "Couldn't download the hand model. Check your connection and try again.";
  return "The hand model couldn't start in this browser. Try another browser.";
}

const nameOf = (list, id) => list.find((x) => x.id === id)?.name || id;

/** One line describing a look, for saved images and messages to a nail tech. */
function describe(look) {
  const design = NAIL_DESIGNS.find((d) => d.id === look.design);
  const parts = [colorName(look.color), design?.name];
  if (design?.accent) parts.push(`with ${colorName(look.color2).toLowerCase()}`);
  parts.push(`${nameOf(NAIL_FINISHES, look.finish).toLowerCase()} finish`);
  return parts.filter(Boolean).join(", ");
}

function readSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
    return Array.isArray(v) ? v.slice(0, 12) : [];
  } catch {
    return [];
  }
}

function Chips({ label, items, value, onChange, note }) {
  const id = `nt-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <div className="nt-group">
      <span className="nt-label" id={id}>
        {label} {note && <span className="nt-value">{note}</span>}
      </span>
      <div className="nt-chips" role="radiogroup" aria-labelledby={id}>
        {items.map((it) => (
          <button
            key={it.id}
            type="button"
            role="radio"
            aria-checked={value === it.id}
            className={`nt-chip${value === it.id ? " is-active" : ""}`}
            onClick={() => onChange(it.id)}
          >
            {it.name}
          </button>
        ))}
      </div>
    </div>
  );
}

function Swatches({ label, colors, value, onPick, custom = false }) {
  const v = String(value || "").toLowerCase();
  return (
    <div className="nt-swatches" role="radiogroup" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c.hex + c.name}
          type="button"
          role="radio"
          aria-checked={v === c.hex.toLowerCase()}
          aria-label={c.name}
          title={c.name}
          className={`nt-swatch${v === c.hex.toLowerCase() ? " is-active" : ""}`}
          style={{ "--sw": c.hex }}
          onClick={() => onPick(c.hex, c.name)}
        />
      ))}
      {custom && (
        <label className="nt-swatch nt-custom" title="Any colour">
          <span className="sr-only">Pick any colour for {label}</span>
          <input type="color" value={value || "#000000"} onChange={(e) => onPick(e.target.value)} />
        </label>
      )}
    </div>
  );
}

const TABS = [
  ["looks", "Looks"],
  ["colour", "Colour"],
  ["design", "Design"],
  ["shape", "Shape"],
  ["adjust", "Adjust"],
];

// The main site's pages, in the same order as the try-on's header.
const SITE_PAGES = [
  ["/", "Lash try-on"],
  ["/nails/", "Nail try-on"],
  ["/lash-map-guide/", "Lash maps"],
  ["/classic-vs-hybrid-vs-volume-lashes/", "Lash types"],
  ["/blog/", "Blog"],
  ["/lash-try-on-for-salons/", "For salons"],
  ["/about/", "About"],
];

export default function NailApp() {
  const [mode, setMode] = useState("start"); // start | photo | camera
  const [photo, setPhoto] = useState(null); // canvas
  const [hands, setHands] = useState([]);
  const [fit, setFit] = useState(null); // { photo, nails, count } once the nail model has fitted the nails
  const [status, setStatus] = useState({ type: "idle" });
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [overrides, setOverrides] = useState({}); // { nailKey: { color, design, ... } }
  const [edits, setEdits] = useState({}); // { nailKey: { dx, dy, scale, rot, hidden } }
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState("looks");
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState(0.5);
  const [dragOver, setDragOver] = useState(false);
  const [inspo, setInspo] = useState([]);
  const [saved, setSaved] = useState(readSaved);
  const [showCompare, setShowCompare] = useState(false);
  const [facingMode, setFacingMode] = useState("environment");
  const [toast, setToast] = useState("");
  const fileRef = useRef(null);
  const inspoRef = useRef(null);
  const canvasRef = useRef(null);
  const videoRef = useRef(null);
  const dragging = useRef(false);
  const liveRef = useRef({}); // current look for the camera loop

  useEffect(() => {
    if (ACCENT) document.documentElement.style.setProperty("--accent", ACCENT);
  }, []);

  // Start downloading the hand and nail models as soon as the page has settled, so they are
  // usually ready by the time a photo is picked. Skipped when the phone asks to save data.
  useEffect(() => {
    if (navigator.connection?.saveData) return undefined;
    const start = () => {
      preloadHandLandmarker();
      loadNailModel().catch(() => {});
    };
    const id = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 2500 }) : window.setTimeout(start, 1200);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  const nails = useMemo(() => {
    if (!photo) return [];
    if (fit?.photo === photo) return fit.nails;
    return hands.flatMap((h, i) => getNails(h.landmarks, h.handedness, photo.width, photo.height, i));
  }, [hands, photo, fit]);
  const painted = nails.filter((n) => n.facing > 0.02 && !edits[n.key]?.hidden).length;
  const lookFor = (nail) => (overrides[nail.key] ? { ...look, ...overrides[nail.key] } : look);
  const skin = useMemo(() => (photo && hands.length ? readSkinTone(photo, hands) : null), [photo, hands]);
  const skinColors = useMemo(() => colorsForSkin(skin), [skin]);
  const selectedNail = nails.find((n) => n.key === selected);
  const active = selectedNail ? lookFor(selectedNail) : look; // what the panel shows
  const swatchCache = useMemo(() => new Map(), []);
  const swatch = (l) => {
    const k = JSON.stringify(l);
    if (!swatchCache.has(k)) swatchCache.set(k, lookSwatch({ ...DEFAULT_LOOK, ...l, length: "medium", size: 1, reach: 0 }));
    return swatchCache.get(k);
  };

  // Colour, design and finish go to the selected nail only, or to every nail.
  function set(patch) {
    if (selected) {
      setOverrides((o) => ({ ...o, [selected]: { ...o[selected], ...patch } }));
      return;
    }
    setLook((l) => ({ ...l, ...patch }));
    // A change for all nails also replaces what single nails had for that setting.
    setOverrides((o) => {
      const keys = Object.keys(patch).filter((k) => PER_NAIL.includes(k));
      if (!keys.length || !Object.keys(o).length) return o;
      const next = {};
      for (const [k, v] of Object.entries(o)) {
        const rest = Object.fromEntries(Object.entries(v).filter(([p]) => !keys.includes(p)));
        if (Object.keys(rest).length) next[k] = rest;
      }
      return next;
    });
  }
  const setEdit = (key, patch) => setEdits((e) => ({ ...e, [key]: { ...e[key], ...patch } }));

  function flash(message) {
    setToast(message);
    setTimeout(() => setToast(""), 2800);
  }

  function applyLook(item) {
    setLook((l) => ({ ...DEFAULT_LOOK, ...item.look, size: l.size, reach: l.reach }));
    const ring = {};
    if (item.accent) nails.filter((n) => n.id === "ring").forEach((n) => (ring[n.key] = item.accent));
    setOverrides(item.overrides || ring);
    setSelected(null);
    track("nail_look", { look: item.id || "saved" });
  }

  function accentRing() {
    const acc =
      look.design === "glitter"
        ? { design: "solid", color: "#c9a14a" }
        : { design: "glitter", color: look.color === "#c9a14a" ? "#bfc3c8" : "#c9a14a" };
    const next = { ...overrides };
    nails.filter((n) => n.id === "ring").forEach((n) => (next[n.key] = acc));
    setOverrides(next);
    setSelected(null);
    track("nail_accent");
  }

  // ---------- photo ----------

  function chooseFile() {
    preloadHandLandmarker();
    fileRef.current?.click();
  }

  async function analyse(canvas) {
    setStatus({ type: "loading", message: "Getting the try-on ready", progress: 0 });
    try {
      loadNailModel().catch(() => {}); // starts the nail model download alongside
      await getHandLandmarker((p) => setStatus({ type: "loading", message: "Getting the try-on ready", progress: p }));
      setStatus({ type: "loading", message: "Looking at your hand" });
      const found = await detectHands(canvas);
      setHands(found);
      if (!found.length) {
        setStatus({ type: "warn", message: "I couldn't find a hand in this photo. Try the back of your hand, fingers spread, in good light, with your whole hand in the picture." });
        track("nail_no_hand");
        return;
      }
      let all = found.flatMap((h, i) => getNails(h.landmarks, h.handedness, canvas.width, canvas.height, i));
      // Fit each nail to its real outline with the nail model; keep the estimate if it can't run.
      setStatus({ type: "loading", message: "Shaping the polish to your nails" });
      try {
        all = await fitNails(canvas, all);
        const count = all.filter((n) => n.fitted && n.facing > 0.02).length;
        setFit({ photo: canvas, nails: all, count });
        track("nail_fitted", { count });
      } catch (err) {
        console.warn("Nail model unavailable, using the estimate", err);
        setFit(null);
      }
      if (!all.some((n) => n.facing > 0.02)) {
        setStatus({ type: "warn", message: "I found your hand, but not your nails. Turn the back of your hand to the camera." });
        track("nail_no_nails");
        return;
      }
      setStatus({ type: "ready" });
      track("nail_detected", { hands: found.length });
    } catch (err) {
      console.error(err);
      setStatus({ type: "error", message: loadErrorMessage(err) });
    }
  }

  function showPhoto(canvas) {
    setHands([]);
    setFit(null);
    setEdits({});
    setOverrides({});
    setSelected(null);
    setCompare(false);
    setPhoto(canvas);
    setMode("photo");
    return analyse(canvas);
  }

  async function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "That file isn't an image. Choose a JPG or PNG photo." });
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      track("nail_photo_added", { method: "upload" });
      await showPhoto(toScaledCanvas(img, img.naturalWidth, img.naturalHeight));
    } catch {
      setStatus({ type: "error", message: "Couldn't open that photo. If it's a HEIC photo from an iPhone, try a screenshot or JPG instead." });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  async function handleInspo(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const colors = photoColors(img, 6);
      setInspo(colors);
      if (colors[0]) set({ color: colors[0] });
      track("nail_inspo_colors");
    } catch {
      flash("Couldn't open that photo.");
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // ---------- live camera ----------

  liveRef.current = { look, mirror: facingMode === "user" };

  function startCamera() {
    preloadHandLandmarker();
    setStatus({ type: "loading", message: "Starting the camera" });
    setMode("camera");
    setSelected(null);
    setCompare(false);
    track("nail_camera");
  }

  useEffect(() => {
    if (mode !== "camera") return undefined;
    let stream;
    let raf = 0;
    let stopped = false;
    const smooth = new Map();
    // Live nail fitting: the model runs in the background on the newest frame (see nailSegmenter.js).
    const corr = new Map(); // nail key -> { c: correction, t: time }
    const fitTimes = [];
    let fitting = false;
    let liveFit = true;
    let frameCanvas = null;
    let latest = [];
    let model = null;
    let nextFit = 0;
    let frames = 0;
    const fpsStart = performance.now();
    loadNailModel()
      .then(() => {
        model = true;
      })
      .catch(() => {
        liveFit = false;
      });

    async function fitInBackground(video) {
      if (fitting || !liveFit || !model || stopped || performance.now() < nextFit) return;
      const nails = latest.filter((n) => n.facingNormal > 0.02);
      if (!nails.length) return;
      fitting = true;
      const t0 = performance.now();
      try {
        const w = video.videoWidth;
        const h = video.videoHeight;
        if (!frameCanvas) frameCanvas = document.createElement("canvas");
        if (frameCanvas.width !== w) frameCanvas.width = w;
        if (frameCanvas.height !== h) frameCanvas.height = h;
        frameCanvas.getContext("2d").drawImage(video, 0, 0, w, h);
        const fitted = await fitNails(frameCanvas, nails);
        const now = performance.now();
        fitted.forEach((f, i) => {
          if (!f.fitted) return;
          const prev = corr.get(f.key);
          corr.set(f.key, { c: blendCorrection(prev && now - prev.t < 5000 ? prev.c : null, nailCorrection(nails[i], f)), t: now });
        });
        fitTimes.push(now - t0);
        if (fitTimes.length > 8) fitTimes.shift();
        const avg = fitTimes.reduce((a, b) => a + b, 0) / fitTimes.length;
        // Leave the device as much time as the fit took, so the camera stays smooth. The result
        // is kept relative to the finger, so it stays right while the hand moves until the next one.
        nextFit = now + Math.min(avg, 2000);
        // On a device far too slow for it, use the estimate only.
        if (fitTimes.length >= 4 && avg > 4000) liveFit = false;
        if (DEBUG)
          window.__nailDebug = {
            ...(window.__nailDebug || {}),
            liveFitMs: Math.round(avg),
            liveFit,
            liveFitted: corr.size,
            fits: (window.__nailDebug?.fits || 0) + 1,
          };
      } catch (err) {
        console.warn("Live nail fit failed", err);
        liveFit = false;
      } finally {
        fitting = false;
      }
    }

    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode, width: { ideal: 1280 }, height: { ideal: 720 } },
          audio: false,
        });
        if (stopped) return;
        const video = videoRef.current;
        video.srcObject = stream;
        await video.play();
        setStatus({ type: "loading", message: "Getting the camera try-on ready", progress: 0 });
        await getHandLandmarker((p) => setStatus({ type: "loading", message: "Getting the camera try-on ready", progress: p }));
        await setHandVideoMode();
        if (stopped) return;
        setStatus({ type: "live" });
        const loop = () => {
          if (stopped) return;
          const canvas = canvasRef.current;
          if (canvas && video.readyState >= 2) {
            const w = video.videoWidth;
            const h = video.videoHeight;
            if (canvas.width !== w) canvas.width = w;
            if (canvas.height !== h) canvas.height = h;
            const ctx = canvas.getContext("2d");
            const found = detectVideoFrame(video, performance.now());
            // Smooth each nail a little between frames so it doesn't shake.
            const list = found
              .flatMap((hh, i) => getNails(hh.landmarks, hh.handedness, w, h, i))
              .map((n) => {
                const prev = smooth.get(n.key);
                if (!prev) return n;
                const lerp = (a, b) => a + (b - a) * 0.55;
                const dx = lerp(prev.dir.x, n.dir.x);
                const dy = lerp(prev.dir.y, n.dir.y);
                const dl = Math.hypot(dx, dy) || 1;
                return {
                  ...n,
                  base: { x: lerp(prev.base.x, n.base.x), y: lerp(prev.base.y, n.base.y) },
                  dir: { x: dx / dl, y: dy / dl },
                  width: lerp(prev.width, n.width),
                  length: lerp(prev.length, n.length),
                  bone: lerp(prev.bone, n.bone),
                };
              });
            smooth.clear();
            list.forEach((n) => smooth.set(n.key, n));
            latest = list;
            const now = performance.now();
            const shown = list.map((n) => {
              const k = corr.get(n.key);
              return k && liveFit && now - k.t < 5000 ? applyCorrection(n, k.c) : n;
            });
            fitInBackground(video);
            frames += 1;
            if (DEBUG && frames % 30 === 0)
              window.__nailDebug = { ...(window.__nailDebug || {}), fps: Math.round((frames * 1000) / (now - fpsStart)) };
            const { look: L, mirror } = liveRef.current;
            ctx.save();
            if (mirror) {
              ctx.translate(w, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(video, 0, 0, w, h);
            drawNails(ctx, shown, L, null, {}, { fast: true });
            ctx.restore();
          }
          raf = requestAnimationFrame(loop);
        };
        loop();
      } catch (err) {
        console.error(err);
        const denied = err?.name === "NotAllowedError" || err?.name === "SecurityError";
        setStatus({
          type: "error",
          message: ["no-webgl", "network", "failed"].includes(err?.code)
            ? loadErrorMessage(err)
            : denied
              ? "Camera access was blocked. Allow the camera for this site in your browser settings, or upload a photo instead."
              : "Couldn't start the camera on this device. Upload a photo instead.",
        });
      }
    })();

    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [mode, facingMode]);

  function takePhoto() {
    const video = videoRef.current;
    if (!video?.videoWidth) return;
    const canvas = toScaledCanvas(video, video.videoWidth, video.videoHeight, facingMode === "user");
    track("nail_photo_added", { method: "camera" });
    showPhoto(canvas);
  }

  // ---------- drawing the photo ----------

  useEffect(() => {
    const canvas = canvasRef.current;
    if (mode !== "photo" || !photo || !canvas) return;
    canvas.width = photo.width;
    canvas.height = photo.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(photo, 0, 0);
    if (SHOW_POINTS) drawHandPoints(ctx, hands.map((h) => h.landmarks), photo.width, photo.height);
    ctx.save();
    if (compare) {
      ctx.beginPath();
      ctx.rect(photo.width * split, 0, photo.width, photo.height);
      ctx.clip();
    }
    drawNails(ctx, nails, lookFor, photo, edits, { selected: compare ? null : selected });
    ctx.restore();
    if (compare) {
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(Math.round(photo.width * split) - 1, 0, 2, photo.height);
    }
  }, [mode, photo, hands, nails, look, overrides, edits, selected, compare, split]);

  useEffect(() => {
    if (import.meta.env.DEV || DEBUG) window.__nailDebug = { hands, nails, skin, fit };
  }, [hands, nails, skin, fit]);

  function pointFromEvent(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvasRef.current.width,
      y: ((e.clientY - rect.top) / rect.height) * canvasRef.current.height,
      fx: (e.clientX - rect.left) / rect.width,
    };
  }

  function onCanvasDown(e) {
    if (mode !== "photo" || status.type !== "ready") return;
    if (compare) {
      dragging.current = true;
      e.currentTarget.setPointerCapture(e.pointerId);
      setSplit(Math.min(0.98, Math.max(0.02, pointFromEvent(e).fx)));
      return;
    }
    const p = pointFromEvent(e);
    const key = nailAt(nails, lookFor, edits, p.x, p.y);
    setSelected(key);
    if (key && (tab === "looks" || tab === "shape")) setTab("colour");
    if (key) track("nail_select");
  }

  // ---------- save, share, compare ----------

  function summaryText() {
    const lines = [`${nameOf(NAIL_SHAPES, look.shape)}, ${nameOf(NAIL_LENGTHS, look.length).toLowerCase()}: ${describe(look)}.`];
    const groups = {};
    for (const n of nails) {
      if (!overrides[n.key] || edits[n.key]?.hidden || n.facing <= 0.02) continue;
      const d = describe({ ...look, ...overrides[n.key] });
      (groups[d] ||= new Set()).add(FINGER_NAMES[n.id].toLowerCase());
    }
    for (const [d, fingers] of Object.entries(groups)) lines.push(`Accent (${[...fingers].join(", ")}): ${d}.`);
    return lines.join("\n");
  }

  function exportCanvas() {
    const src = canvasRef.current;
    const footer = Math.max(64, Math.round(src.width * 0.08));
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height + footer;
    const ctx = out.getContext("2d");
    ctx.drawImage(src, 0, 0);
    ctx.fillStyle = "#09080b";
    ctx.fillRect(0, src.height, out.width, footer);
    const fs = Math.round(footer * 0.26);
    ctx.font = `600 ${fs}px Geist, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f5f1f4";
    ctx.fillText(`${describe(look)} · ${nameOf(NAIL_SHAPES, look.shape)}`, footer * 0.3, src.height + footer * 0.36);
    ctx.fillStyle = "#a69ca5";
    ctx.font = `500 ${Math.round(fs * 0.85)}px Geist, system-ui, sans-serif`;
    ctx.fillText(MAIN_SITE ? "lashtryon.com/nails" : `${SALON_NAME} · nail try-on`, footer * 0.3, src.height + footer * 0.7);
    return out;
  }

  function save() {
    exportCanvas().toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "my-nails.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      track("nail_saved", { design: look.design });
    }, "image/png");
  }

  async function share() {
    const text = `My nail look:\n${summaryText()}`;
    try {
      const blob = await new Promise((r) => exportCanvas().toBlob(r, "image/png"));
      const file = new File([blob], "my-nails.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text });
        track("nail_shared", { method: "share" });
        return;
      }
    } catch (err) {
      if (err?.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      flash("Look copied. Paste it to your nail tech with the saved picture.");
    } catch {
      flash("Picture saved. Send it to your nail tech.");
    }
    save();
  }

  function sendToSalon() {
    const text = `Hi ${SALON_NAME}, I'd like these nails:\n${summaryText()}`;
    window.open(`https://wa.me/${SALON_WHATSAPP}?text=${encodeURIComponent(text)}`, "_blank", "noopener");
    track("generate_lead", { method: "whatsapp", product: "nails" });
  }

  function saveLook() {
    const src = canvasRef.current;
    const s = 160 / Math.max(src.width, src.height);
    const c = document.createElement("canvas");
    c.width = Math.round(src.width * s);
    c.height = Math.round(src.height * s);
    c.getContext("2d").drawImage(src, 0, 0, c.width, c.height);
    // Accent nails are kept by finger, so they work on the next photo too.
    const fingers = {};
    for (const [k, v] of Object.entries(overrides)) fingers[k.split("-")[1]] = v;
    const item = { id: `s${Date.now()}`, name: describe(look), look, fingers, thumb: c.toDataURL("image/jpeg", 0.7) };
    const next = [item, ...saved].slice(0, 12);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // Storage full or blocked: keep it for this visit.
    }
    flash("Look saved. You'll find it under Looks.");
    track("nail_look_saved");
  }

  function applySaved(item) {
    const ov = {};
    for (const n of nails) if (item.fingers?.[n.id]) ov[n.key] = item.fingers[n.id];
    applyLook({ id: "saved", look: item.look, overrides: ov });
  }

  function removeSaved(id) {
    const next = saved.filter((s) => s.id !== id);
    setSaved(next);
    try {
      localStorage.setItem(SAVED_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function backToStart() {
    setMode("start");
    setPhoto(null);
    setHands([]);
    setStatus({ type: "idle" });
  }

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

  const notice =
    status.type === "warn" || status.type === "error" ? (
      <p className={`notice ${status.type === "error" ? "notice-error" : "notice-warn"}`} role="alert">
        {status.message}
      </p>
    ) : null;
  const ready = mode === "photo" && status.type === "ready";
  const design = NAIL_DESIGNS.find((d) => d.id === active.design);
  const editing = selectedNail ? `${FINGER_NAMES[selectedNail.id]} nail` : "All nails";
  const sendButtons = (
<div className="nt-cta-row">
                  {!MAIN_SITE && SALON_WHATSAPP ? (
                    <button type="button" className="primary-btn" onClick={sendToSalon}>
                      Send to {SALON_NAME}
                    </button>
                  ) : (
                    <button type="button" className="primary-btn" onClick={share}>
                      Send to my nail tech
                    </button>
                  )}
                  {!MAIN_SITE && BOOKING_URL && (
                    <a
                      className="secondary-btn"
                      href={BOOKING_URL}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => track("book_click", { product: "nails" })}
                    >
                      Book this look
                    </a>
                  )}
                </div>
  );

  return (
    <div className="app nt-app" id="top">
      {!EMBED && (
        <header className="topbar">
          <a className="brand nt-brand" href={MAIN_SITE ? "/" : "#top"}>
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 40 40" width="40" height="40">
                <path d="M14 34V17c0-4 2.7-7 6-7s6 3 6 7v17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                <path d="M16.5 19c0-2.6 1.6-4.5 3.5-4.5s3.5 1.9 3.5 4.5v3.5h-7z" fill="currentColor" />
              </svg>
            </span>
            <div>
              <div className="brand-name">{BRAND}</div>
              <div className="brand-sub">{MAIN_SITE ? "by Lash Try-On · beta" : "Virtual nail try-on"}</div>
            </div>
          </a>
          {MAIN_SITE ? (
            <>
              <nav className="site-nav" aria-label="Main">
                {SITE_PAGES.map(([href, label]) => (
                  <a key={href} href={href} aria-current={href === "/nails/" ? "page" : undefined}>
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
                    <a key={href} href={href} aria-current={href === "/nails/" ? "page" : undefined}>
                      {label}
                    </a>
                  ))}
                </nav>
              </details>
            </>
          ) : (
            BOOKING_URL && (
              <a className="primary-btn btn-sm nt-nav" href={BOOKING_URL} target="_blank" rel="noreferrer">
                Book
              </a>
            )
          )}
        </header>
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
      <input
        ref={inspoRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(e) => {
          handleInspo(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <main id="main" tabIndex={-1}>
        {mode === "start" ? (
          <>
            <section className={`nt-hero${dragOver ? " is-drag" : ""}`} {...dropProps}>
              <div className="nt-hero-copy">
                <p className="nx-eyebrow">
                  <span className="nx-eyebrow-dot" aria-hidden="true" />
                  Virtual nail try-on · free · beta
                </p>
                <h1>
                  Try nail colours and designs on <em>your own</em> hand
                </h1>
                <p className="nt-lede">
                  Live camera or photo. 32 polish colours, 15 nail art designs, 6 finishes and 7 shapes, plus accent
                  nails, picks for your skin tone and trending looks.
                </p>
                <div className="nt-cta">
                  <button type="button" className="primary-btn btn-lg" onClick={chooseFile}>
                    Upload a hand photo
                  </button>
                  <button type="button" className="secondary-btn btn-lg" onClick={startCamera}>
                    Use live camera
                  </button>
                </div>
                {notice}
                <ul className="nt-tips">
                  <li>Back of your hand to the camera, fingers a little apart</li>
                  <li>Your whole hand in the picture, in good, even light</li>
                  <li>Everything runs on your device. Nothing is uploaded.</li>
                </ul>
              </div>
              <div className="nt-hero-visual" aria-hidden="true">
                <div className="nx-device nt-device">
                  <div className="nx-device-top">
                    <span className="nx-dot" />
                    <span className="nx-device-label">Trending looks</span>
                    <span className="nx-device-tag">{NAIL_LOOKS.length} looks</span>
                  </div>
                  <div className="nt-fan">
                    {NAIL_LOOKS.slice(0, 5).map((l, i) => (
                      <img key={l.name} src={swatch(l.look)} alt="" width="64" height="96" style={{ "--i": i - 2 }} />
                    ))}
                  </div>
                  <div className="nt-fan-names">
                    {NAIL_LOOKS.slice(0, 5).map((l) => (
                      <span key={l.name}>{l.name}</span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <section className="nt-features" aria-label="What you can try">
              {[
                ["Live camera", "See the polish on your nails as you move your hand, then take a photo to keep editing."],
                ["Nail art", "French tip, ombré, chrome, cat eye, aura, marble, half moon, dots, hearts, stars, leopard, swirl and gems."],
                ["Finishes and shapes", "Gloss, matte, jelly, pearl, shimmer and metallic, on round, oval, squoval, square, almond, coffin or stiletto nails."],
                ["Accent nails", "Tap any nail on your photo to give it its own colour or design, or to move and resize it."],
                ["Picks for your skin", "The page reads the skin tone in your photo and suggests shades that tend to suit it."],
                ["Colours from a photo", "Saw a colour you love? Upload that picture and try its colours on your nails."],
                ["Trending looks", "Glazed donut, milky French, cherry mocha, aura nails and more in one tap."],
                ["Save and compare", "Save looks, see four side by side on your hand, and send the picture to your nail tech."],
              ].map(([title, text]) => (
                <div className="nt-feature" key={title}>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              ))}
            </section>
          </>
        ) : (
          <div className="nt-studio">
            <section className="nt-stage" aria-label="Your nails" {...dropProps}>
              <div className="nt-canvas-wrap">
                <canvas
                  ref={canvasRef}
                  className={`nt-canvas${ready && !compare ? " is-tappable" : ""}`}
                  role="img"
                  aria-label={`Your hand with ${describe(look)} nails`}
                  onPointerDown={onCanvasDown}
                  onPointerMove={(e) => dragging.current && setSplit(Math.min(0.98, Math.max(0.02, pointFromEvent(e).fx)))}
                  onPointerUp={() => (dragging.current = false)}
                />
                <video ref={videoRef} className="nt-video" playsInline muted aria-hidden="true" />
                {status.type === "loading" && (
                  <div className="nt-overlay" role="status" aria-live="polite">
                    {photo && <span className="nt-scan" aria-hidden="true" />}
                    <span className="nt-overlay-card">
                      <span className="nt-spinner" aria-hidden="true" />
                      <span>
                        {status.message}
                        {status.progress > 0 && status.progress < 1 ? ` · ${Math.round(status.progress * 100)}%` : ""}
                      </span>
                      {status.progress > 0 && status.progress < 1 && (
                        <span className="nt-progress">
                          <span style={{ width: `${Math.round(status.progress * 100)}%` }} />
                        </span>
                      )}
                    </span>
                  </div>
                )}
                {mode === "camera" && status.type === "live" && (
                  <div className="nt-live-bar">
                    <span className="nt-live-dot">Live</span>
                    <button type="button" className="nt-shutter" onClick={takePhoto} aria-label="Take photo" />
                    <button
                      type="button"
                      className="icon-btn glass"
                      onClick={() => setFacingMode((f) => (f === "user" ? "environment" : "user"))}
                      aria-label="Switch camera"
                    >
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                        <path
                          d="M4 7h3l2-2h6l2 2h3v12H4z M9 13a3 3 0 0 0 5.6 1.5 M15 11a3 3 0 0 0-5.6-1.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </div>
                )}
              </div>
              <div className="nt-stage-bar">
                <button type="button" className="ghost-btn btn-sm" onClick={mode === "camera" ? backToStart : chooseFile}>
                  {mode === "camera" ? "Close camera" : "New photo"}
                </button>
                {mode === "photo" && (
                  <>
                    <button
                      type="button"
                      className={`ghost-btn btn-sm${compare ? " is-on" : ""}`}
                      aria-pressed={compare}
                      onClick={() => setCompare((c) => !c)}
                      disabled={!ready}
                    >
                      Before / after
                    </button>
                    <button type="button" className="ghost-btn btn-sm" onClick={saveLook} disabled={!ready}>
                      Save look
                    </button>
                    <button type="button" className="ghost-btn btn-sm" onClick={save} disabled={!ready}>
                      Save image
                    </button>
                  </>
                )}
                {mode === "camera" && (
                  <button type="button" className="ghost-btn btn-sm" onClick={chooseFile}>
                    Upload a photo
                  </button>
                )}
              </div>
              {notice}
              {mode === "camera" && status.type === "live" && (
                <p className="nt-hint">Hold the back of your hand to the camera. Tap the white button to keep a photo and edit single nails.</p>
              )}
              {ready && (
                <p className="nt-hint">
                  {compare
                    ? "Drag on the photo to move the line."
                    : `${painted} nail${painted === 1 ? "" : "s"} found${fit?.count ? `, ${fit.count} fitted to their real shape` : ""}. Tap a nail to paint or move just that one.`}
                </p>
              )}
              {ready && sendButtons}
            </section>

            <aside className="nt-panel" aria-label="Choose your nails">
              <div className="nt-editing">
                <span>
                  Painting: <strong>{editing}</strong>
                </span>
                {selected ? (
                  <button type="button" className="link-btn" onClick={() => setSelected(null)}>
                    Back to all nails
                  </button>
                ) : (
                  mode === "photo" && <span className="nt-muted">Tap a nail to change only that one</span>
                )}
              </div>
              <div className="nt-tabs" role="tablist" aria-label="Edit">
                {TABS.map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className={`nt-tab${tab === id ? " is-active" : ""}`}
                    onClick={() => setTab(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="nt-tab-body" role="tabpanel">
                {tab === "looks" && (
                  <>
                    <div className="nt-group">
                      <span className="nt-label">Trending looks</span>
                      <div className="nt-looks">
                        {NAIL_LOOKS.map((item) => (
                          <button key={item.id} type="button" className="nt-look" onClick={() => applyLook(item)}>
                            <img src={swatch(item.look)} alt="" width="48" height="48" />
                            <span>{item.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {saved.length > 0 && (
                      <div className="nt-group">
                        <span className="nt-label nt-label-row">
                          Your saved looks
                          {saved.length > 1 && ready && (
                            <button type="button" className="link-btn" onClick={() => setShowCompare(true)}>
                              Compare on my hand
                            </button>
                          )}
                        </span>
                        <ul className="nt-saved">
                          {saved.map((s) => (
                            <li key={s.id}>
                              <button type="button" className="nt-saved-main" onClick={() => applySaved(s)}>
                                <img src={s.thumb} alt="" />
                                <span>{s.name}</span>
                              </button>
                              <button type="button" className="icon-btn soft nt-saved-x" onClick={() => removeSaved(s.id)} aria-label={`Remove ${s.name}`}>
                                ×
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </>
                )}

                {tab === "colour" && (
                  <>
                    {skinColors.length > 0 && (
                      <div className="nt-group">
                        <span className="nt-label">
                          Picks for your skin{" "}
                          <span className="nt-value">
                            {skin.undertone} undertone, {skin.depth}
                          </span>
                        </span>
                        <Swatches label="Picks for your skin" colors={skinColors} value={active.color} onPick={(color) => set({ color })} />
                        <span className="nt-muted">A starting point read from your photo. Light can change it.</span>
                      </div>
                    )}
                    {NAIL_COLOR_GROUPS.map((g) => (
                      <div className="nt-group" key={g.name}>
                        <span className="nt-label">{g.name}</span>
                        <Swatches
                          label={g.name}
                          colors={g.colors.map(([name, hex]) => ({ name, hex }))}
                          value={active.color}
                          onPick={(color, name) => {
                            set({ color });
                            track("nail_color", { color: name || "custom" });
                          }}
                        />
                      </div>
                    ))}
                    <div className="nt-group">
                      <span className="nt-label">
                        Any colour <span className="nt-value">{colorName(active.color)}</span>
                      </span>
                      <div className="nt-row">
                        <label className="nt-swatch nt-custom nt-custom-lg" title="Any colour">
                          <span className="sr-only">Pick any colour</span>
                          <input type="color" value={active.color} onChange={(e) => set({ color: e.target.value })} />
                        </label>
                        <button type="button" className="ghost-btn btn-sm" onClick={() => inspoRef.current?.click()}>
                          Colours from a photo
                        </button>
                      </div>
                      {inspo.length > 0 && (
                        <Swatches label="From your photo" colors={inspo.map((hex) => ({ hex, name: hex }))} value={active.color} onPick={(color) => set({ color })} />
                      )}
                    </div>
                  </>
                )}

                {tab === "design" && (
                  <>
                    <div className="nt-group">
                      <span className="nt-label">Nail art</span>
                      <div className="nt-designs">
                        {NAIL_DESIGNS.map((d) => (
                          <button
                            key={d.id}
                            type="button"
                            className={`nt-design${active.design === d.id ? " is-active" : ""}`}
                            aria-pressed={active.design === d.id}
                            onClick={() => {
                              set(d.id === "french" && active.design !== "french" ? { design: d.id, color: "#ffffff" } : { design: d.id });
                              track("nail_design", { design: d.id });
                            }}
                          >
                            <img
                              src={swatch({ ...active, design: d.id, color: d.id === "french" ? "#ffffff" : active.color })}
                              alt=""
                              width="44"
                              height="44"
                            />
                            <span>{d.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                    {design?.accent && (
                      <div className="nt-group">
                        <span className="nt-label">
                          Second colour <span className="nt-value">{colorName(active.color2)}</span>
                        </span>
                        <Swatches label="Second colour" colors={SECOND_COLORS} value={active.color2} onPick={(color2) => set({ color2 })} custom />
                      </div>
                    )}
                    <Chips label="Finish" items={NAIL_FINISHES} value={active.finish} onChange={(finish) => set({ finish })} />
                    {mode === "photo" && (
                      <div className="nt-group">
                        <span className="nt-label">Accent nails</span>
                        <div className="nt-row">
                          <button type="button" className="ghost-btn btn-sm" onClick={accentRing} disabled={!ready}>
                            Accent ring fingers
                          </button>
                          {Object.keys(overrides).length > 0 && (
                            <button type="button" className="link-btn" onClick={() => setOverrides({})}>
                              Clear accents
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                )}

                {tab === "shape" && (
                  <>
                    <Chips label="Shape" note="all nails" items={NAIL_SHAPES} value={look.shape} onChange={(shape) => setLook((l) => ({ ...l, shape }))} />
                    <Chips label="Length" note="all nails" items={NAIL_LENGTHS} value={look.length} onChange={(length) => setLook((l) => ({ ...l, length }))} />
                  </>
                )}

                {tab === "adjust" &&
                  (selectedNail ? (
                    <div className="nt-group">
                      <span className="nt-label">Move this nail</span>
                      {[
                        ["Toward fingertip", "dy", -0.5, 0.5, 0],
                        ["Sideways", "dx", -0.4, 0.4, 0],
                        ["Size", "scale", 0.6, 1.5, 1],
                        ["Turn", "rot", -0.6, 0.6, 0],
                      ].map(([label, k, min, max, def]) => (
                        <label className="nt-range" key={k}>
                          <span>{label}</span>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            step="0.01"
                            value={edits[selected]?.[k] ?? def}
                            onChange={(e) => setEdit(selected, { [k]: +e.target.value })}
                          />
                        </label>
                      ))}
                      <div className="nt-row">
                        <button
                          type="button"
                          className="ghost-btn btn-sm"
                          onClick={() => {
                            setEdit(selected, { hidden: true });
                            setSelected(null);
                          }}
                        >
                          Hide this nail
                        </button>
                        <button type="button" className="link-btn" onClick={() => setEdits((e) => ({ ...e, [selected]: {} }))}>
                          Reset this nail
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="nt-group">
                      <span className="nt-label">All nails</span>
                      <label className="nt-range">
                        <span>Nail width</span>
                        <input type="range" min="0.7" max="1.35" step="0.01" value={look.size} onChange={(e) => setLook((l) => ({ ...l, size: +e.target.value }))} />
                      </label>
                      <label className="nt-range">
                        <span>Move toward fingertip</span>
                        <input type="range" min="-0.4" max="0.4" step="0.01" value={look.reach} onChange={(e) => setLook((l) => ({ ...l, reach: +e.target.value }))} />
                      </label>
                      <div className="nt-row">
                        <button
                          type="button"
                          className="link-btn"
                          onClick={() => {
                            setLook((l) => ({ ...l, size: 1, reach: 0 }));
                            setEdits({});
                          }}
                        >
                          Reset all nails
                        </button>
                      </div>
                      <span className="nt-muted">To move, resize, turn or hide one nail, tap it on your photo.</span>
                    </div>
                  ))}
              </div>
              {ready && <div className="nt-cta-mobile">{sendButtons}</div>}
              <p className="nt-note">A preview drawn on your photo. Real polish can look a little different in person.</p>
            </aside>
          </div>
        )}

        {showCompare && ready && (
          <CompareLooks
            photo={photo}
            nails={nails}
            edits={edits}
            saved={saved.slice(0, 4)}
            onClose={() => setShowCompare(false)}
            onPick={(s) => {
              applySaved(s);
              setShowCompare(false);
            }}
          />
        )}

        {MAIN_SITE && (
          <section className="nt-info" aria-labelledby="nt-how">
            <h2 id="nt-how">How the nail try-on works</h2>
            <ol>
              <li>Hold the back of your hand to the live camera, or upload a photo of it in good light.</li>
              <li>The page finds your fingers and places a nail on each one, right in your browser.</li>
              <li>Pick a trending look or build your own: colour, nail art, finish, shape and length.</li>
              <li>Tap single nails for accents, save your favourites, compare them, and send the picture to your nail tech.</li>
            </ol>
            <h2>For nail salons</h2>
            <p>
              Salons can have their own version with their name, colours and booking button, so clients can try designs
              before they book. <a href="/#contact">Ask about a salon version</a>.
            </p>
            <h2>Questions</h2>
            <dl>
              <dt>Is my photo uploaded?</dt>
              <dd>No. Your photo and the camera stay in your own browser, and saved looks stay on your device.</dd>
              <dt>Why are some nails missing or a little off?</dt>
              <dd>
                It works best on the back of the hand with fingers spread. Curled fingers, palms and very close-up photos are
                harder to read. Tap a nail to move or resize it, or use Adjust for all nails.
              </dd>
              <dt>How are the skin tone picks chosen?</dt>
              <dd>
                The page reads the colour of the back of your hand and suggests shades that often suit that undertone. Light
                changes skin colour, so treat it as a starting point. More in{" "}
                <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a>.
              </dd>
              <dt>Is it free?</dt>
              <dd>Yes, with no sign-up.</dd>
            </dl>
          </section>
        )}
      </main>
      {toast && (
        <div className="toast nt-toast" role="status">
          {toast}
        </div>
      )}
      {MAIN_SITE && !EMBED && <footer className="lt-foot" dangerouslySetInnerHTML={{ __html: footerHTML() }} />}
    </div>
  );
}

// Up to four saved looks drawn on the same hand, side by side.
function CompareLooks({ photo, nails, edits, saved, onClose, onPick }) {
  const refs = useRef([]);
  useEffect(() => {
    saved.forEach((s, i) => {
      const c = refs.current[i];
      if (!c) return;
      const scale = Math.min(1, 520 / Math.max(photo.width, photo.height));
      c.width = Math.round(photo.width * scale);
      c.height = Math.round(photo.height * scale);
      const ctx = c.getContext("2d");
      ctx.scale(scale, scale);
      ctx.drawImage(photo, 0, 0);
      drawNails(ctx, nails, (n) => (s.fingers?.[n.id] ? { ...s.look, ...s.fingers[n.id] } : s.look), photo, edits);
    });
  }, [photo, nails, edits, saved]);
  return (
    <div className="nt-modal" role="presentation" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="nt-compare" role="dialog" aria-modal="true" aria-labelledby="nt-compare-title">
        <div className="nt-compare-head">
          <h2 id="nt-compare-title">Your saved looks on your hand</h2>
          <button type="button" className="icon-btn soft" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="nt-compare-grid">
          {saved.map((s, i) => (
            <button type="button" key={s.id} className="nt-compare-item" onClick={() => onPick(s)}>
              <canvas ref={(el) => (refs.current[i] = el)} />
              <span>{s.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
