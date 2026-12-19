import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "../lib/analytics.js";
import { getHandLandmarker, preloadHandLandmarker, detectHands } from "../lib/handLandmarker.js";
import { getNails } from "../lib/nailGeometry.js";
import {
  DEFAULT_LOOK,
  NAIL_COLORS,
  NAIL_DESIGNS,
  NAIL_LENGTHS,
  NAIL_SHAPES,
  drawHandPoints,
  drawNails,
} from "../lib/nailRenderer.js";
import { footerHTML } from "../siteFooter.js";
import { MAX_PHOTO_SIDE } from "../config.js";

const DEBUG = new URLSearchParams(window.location.search).get("debug") === "1";

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

function toScaledCanvas(img) {
  const scale = Math.min(1, MAX_PHOTO_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scale);
  c.height = Math.round(img.naturalHeight * scale);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return c;
}

function loadErrorMessage(err) {
  if (err?.code === "no-webgl") return "This browser has graphics (WebGL) turned off. Try Chrome or Safari, or turn on hardware acceleration.";
  if (err?.code === "network") return "Couldn't download the hand model. Check your connection and try again.";
  return "The hand model couldn't start in this browser. Try another browser.";
}

const colorName = (hex) => NAIL_COLORS.find((c) => c.hex.toLowerCase() === hex.toLowerCase())?.name || "Custom colour";

function Chips({ label, items, value, onChange }) {
  return (
    <div className="nt-group">
      <span className="nt-label" id={`nt-${label}`}>{label}</span>
      <div className="nt-chips" role="radiogroup" aria-labelledby={`nt-${label}`}>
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

export default function NailApp() {
  const [photo, setPhoto] = useState(null); // canvas
  const [hands, setHands] = useState([]);
  const [status, setStatus] = useState({ type: "idle" });
  const [look, setLook] = useState(DEFAULT_LOOK);
  const [compare, setCompare] = useState(false);
  const [split, setSplit] = useState(0.5);
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef(null);
  const canvasRef = useRef(null);
  const dragging = useRef(false);

  const nails = useMemo(() => {
    if (!photo) return [];
    return hands.flatMap((h) => getNails(h.landmarks, h.handedness, photo.width, photo.height));
  }, [hands, photo]);
  const painted = nails.filter((n) => n.facing > 0.02).length;

  const set = (patch) => setLook((l) => ({ ...l, ...patch }));

  function chooseFile() {
    preloadHandLandmarker();
    fileRef.current?.click();
  }

  async function analyse(canvas) {
    setStatus({ type: "loading", message: "Loading the hand model", progress: 0 });
    try {
      await getHandLandmarker((p) => setStatus({ type: "loading", message: "Loading the hand model", progress: p }));
      setStatus({ type: "loading", message: "Finding your nails" });
      const found = await detectHands(canvas);
      setHands(found);
      if (!found.length) {
        setStatus({ type: "warn", message: "I couldn't find a hand in this photo. Try the back of your hand, fingers spread, in good light, with your whole hand in the picture." });
        track("nail_no_hand");
        return;
      }
      const all = found.flatMap((h) => getNails(h.landmarks, h.handedness, canvas.width, canvas.height));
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

  async function handleFile(file) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setStatus({ type: "error", message: "That file isn't an image. Choose a JPG or PNG photo." });
      return;
    }
    const url = URL.createObjectURL(file);
    try {
      const img = await loadImage(url);
      const canvas = toScaledCanvas(img);
      setHands([]);
      setPhoto(canvas);
      setCompare(false);
      track("nail_photo_added");
      await analyse(canvas);
    } catch {
      setStatus({ type: "error", message: "Couldn't open that photo. If it's a HEIC photo from an iPhone, try a screenshot or JPG instead." });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  // Redraw whenever the photo, the nails or the look change.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!photo || !canvas) return;
    canvas.width = photo.width;
    canvas.height = photo.height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(photo, 0, 0);
    if (DEBUG) drawHandPoints(ctx, hands.map((h) => h.landmarks), photo.width, photo.height);
    ctx.save();
    if (compare) {
      ctx.beginPath();
      ctx.rect(photo.width * split, 0, photo.width, photo.height);
      ctx.clip();
    }
    drawNails(ctx, nails, look, photo);
    ctx.restore();
    if (compare) {
      const x = Math.round(photo.width * split);
      ctx.fillStyle = "rgba(255,255,255,0.9)";
      ctx.fillRect(x - 1, 0, 2, photo.height);
    }
  }, [photo, hands, nails, look, compare, split]);

  useEffect(() => {
    if (import.meta.env.DEV || DEBUG) window.__nailDebug = { hands, nails };
  }, [hands, nails]);

  function splitFromEvent(e) {
    const rect = canvasRef.current.getBoundingClientRect();
    setSplit(Math.min(0.98, Math.max(0.02, (e.clientX - rect.left) / rect.width)));
  }

  function save() {
    const src = canvasRef.current;
    if (!src) return;
    const footer = Math.max(56, Math.round(src.width * 0.07));
    const out = document.createElement("canvas");
    out.width = src.width;
    out.height = src.height + footer;
    const ctx = out.getContext("2d");
    ctx.drawImage(src, 0, 0);
    ctx.fillStyle = "#09080b";
    ctx.fillRect(0, src.height, out.width, footer);
    ctx.fillStyle = "#f5f1f4";
    const fs = Math.round(footer * 0.32);
    ctx.font = `600 ${fs}px Geist, system-ui, sans-serif`;
    ctx.textBaseline = "middle";
    const design = NAIL_DESIGNS.find((d) => d.id === look.design)?.name;
    const shape = NAIL_SHAPES.find((s) => s.id === look.shape)?.name;
    ctx.fillText(`${colorName(look.color)} · ${design} · ${shape}`, footer * 0.35, src.height + footer / 2);
    ctx.textAlign = "right";
    ctx.fillStyle = "#a69ca5";
    ctx.fillText("lashtryon.com/nails", out.width - footer * 0.35, src.height + footer / 2);
    out.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "my-nails.png";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      track("nail_saved", { design: look.design });
    }, "image/png");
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

  return (
    <div className="app nt-app">
      <header className="topbar">
        <a className="brand nt-brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="40" height="40">
              <path d="M14 34V17c0-4 2.7-7 6-7s6 3 6 7v17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              <path d="M16.5 19c0-2.6 1.6-4.5 3.5-4.5s3.5 1.9 3.5 4.5v3.5h-7z" fill="currentColor" />
            </svg>
          </span>
          <div>
            <div className="brand-name">Nail Try-On</div>
            <div className="brand-sub">by Lash Try-On · beta</div>
          </div>
        </a>
        <nav className="nt-nav" aria-label="Main">
          <a href="/">Lash try-on</a>
        </nav>
      </header>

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

      <main id="main" tabIndex={-1}>
        {!photo ? (
          <section className={`nt-hero${dragOver ? " is-drag" : ""}`} {...dropProps}>
            <p className="nt-kicker">Virtual nail try-on · free · beta</p>
            <h1>Try nail colours and designs on your own hand</h1>
            <p className="nt-lede">
              Upload a photo of your hand and see 17 polish colours, French tips, ombré, glitter and chrome on your own
              nails before your appointment.
            </p>
            <div className="nt-cta">
              <button type="button" className="primary-btn btn-lg" onClick={chooseFile}>
                Upload a hand photo
              </button>
            </div>
            {notice}
            <ul className="nt-tips">
              <li>Back of your hand to the camera, fingers a little apart</li>
              <li>Your whole hand in the photo, in good, even light</li>
              <li>Your photo stays on your device. Nothing is uploaded.</li>
            </ul>
          </section>
        ) : (
          <div className="nt-studio">
            <section className="nt-stage" aria-label="Your nails" {...dropProps}>
              <div className="nt-canvas-wrap">
                <canvas
                  ref={canvasRef}
                  className="nt-canvas"
                  role="img"
                  aria-label={`Your hand with ${colorName(look.color)} nails`}
                  onPointerDown={(e) => {
                    if (!compare) return;
                    dragging.current = true;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    splitFromEvent(e);
                  }}
                  onPointerMove={(e) => dragging.current && splitFromEvent(e)}
                  onPointerUp={() => (dragging.current = false)}
                />
                {status.type === "loading" && (
                  <div className="nt-overlay" role="status" aria-live="polite">
                    <span>{status.message}</span>
                    {status.progress > 0 && status.progress < 1 && (
                      <span className="nt-progress">
                        <span style={{ width: `${Math.round(status.progress * 100)}%` }} />
                      </span>
                    )}
                  </div>
                )}
              </div>
              <div className="nt-stage-bar">
                <button type="button" className="ghost-btn btn-sm" onClick={chooseFile}>
                  New photo
                </button>
                <button
                  type="button"
                  className={`ghost-btn btn-sm${compare ? " is-on" : ""}`}
                  aria-pressed={compare}
                  onClick={() => setCompare((c) => !c)}
                  disabled={status.type !== "ready"}
                >
                  {compare ? "Hide before" : "Before / after"}
                </button>
                <button type="button" className="secondary-btn btn-sm" onClick={save} disabled={status.type !== "ready"}>
                  Save image
                </button>
              </div>
              {compare && <p className="nt-hint">Drag on the photo to move the line.</p>}
              {notice}
              {status.type === "ready" && (
                <p className="nt-hint">
                  {painted} nail{painted === 1 ? "" : "s"} found. If a nail sits a little off, open Fine-tune.
                </p>
              )}
            </section>

            <aside className="nt-panel" aria-label="Choose your nails">
              <div className="nt-group">
                <span className="nt-label">
                  Colour <span className="nt-value">{colorName(look.color)}</span>
                </span>
                <div className="nt-swatches" role="radiogroup" aria-label="Colour">
                  {NAIL_COLORS.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      role="radio"
                      aria-checked={look.color === c.hex}
                      aria-label={c.name}
                      title={c.name}
                      className={`nt-swatch${look.color === c.hex ? " is-active" : ""}`}
                      style={{ "--sw": c.hex }}
                      onClick={() => {
                        set({ color: c.hex });
                        track("nail_color", { color: c.id });
                      }}
                    />
                  ))}
                  <label className="nt-swatch nt-custom" title="Any colour">
                    <span className="sr-only">Pick any colour</span>
                    <input type="color" value={look.color} onChange={(e) => set({ color: e.target.value })} />
                  </label>
                </div>
              </div>
              <Chips
                label="Design"
                items={NAIL_DESIGNS}
                value={look.design}
                onChange={(design) => {
                  set(design === "french" && look.design !== "french" ? { design, color: "#f3efe9" } : { design });
                  track("nail_design", { design });
                }}
              />
              <Chips label="Shape" items={NAIL_SHAPES} value={look.shape} onChange={(shape) => set({ shape })} />
              <Chips label="Length" items={NAIL_LENGTHS} value={look.length} onChange={(length) => set({ length })} />
              <label className="nt-switch">
                <input type="checkbox" checked={look.gloss} onChange={(e) => set({ gloss: e.target.checked })} />
                <span>Glossy finish</span>
              </label>
              <details className="nt-fine">
                <summary>Fine-tune</summary>
                <label className="nt-range">
                  <span>Nail width</span>
                  <input type="range" min="0.7" max="1.35" step="0.01" value={look.size} onChange={(e) => set({ size: +e.target.value })} />
                </label>
                <label className="nt-range">
                  <span>Move toward fingertip</span>
                  <input type="range" min="-0.4" max="0.4" step="0.01" value={look.reach} onChange={(e) => set({ reach: +e.target.value })} />
                </label>
                <button type="button" className="link-btn" onClick={() => set({ size: 1, reach: 0 })}>
                  Reset
                </button>
              </details>
              <p className="nt-note">
                This is a preview drawn on your photo. Real polish can look a little different in person.
              </p>
            </aside>
          </div>
        )}

        <section className="nt-info" aria-labelledby="nt-how">
          <h2 id="nt-how">How the nail try-on works</h2>
          <ol>
            <li>Take a photo of the back of your hand, or both hands, in good light.</li>
            <li>The page finds your fingers and places a nail on each one, right in your browser.</li>
            <li>Pick a colour, design, shape and length, then save the picture for your nail tech.</li>
          </ol>
          <h2>Questions</h2>
          <dl>
            <dt>Is my photo uploaded?</dt>
            <dd>No. Your photo is read and drawn on in your own browser, and nothing is kept after you close the page.</dd>
            <dt>Why are some nails missing or a little off?</dt>
            <dd>
              It works best on the back of the hand with fingers spread. Curled fingers, palms and very close-up photos are
              harder to read. Use Fine-tune to move or resize the nails.
            </dd>
            <dt>Is it free?</dt>
            <dd>Yes, with no sign-up.</dd>
          </dl>
        </section>
      </main>
      {/* Same footer as the rest of the site (our own fixed markup). */}
      <footer className="lt-foot" dangerouslySetInnerHTML={{ __html: footerHTML() }} />
    </div>
  );
}
