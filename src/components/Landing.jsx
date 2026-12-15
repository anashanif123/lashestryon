import { useEffect, useState } from "react";
import { StyleThumb } from "./StylePicker.jsx";
import SalonProof from "./SalonProof.jsx";
import { specText } from "../lib/lashStyles.js";

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

// Large drawn eye that slowly cycles through the styles, made with the same renderer as the try-on.
function HeroShowcase({ styles }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || reducedMotion() || styles.length < 2) return undefined;
    const t = setInterval(() => setI((n) => (n + 1) % styles.length), 2400);
    return () => clearInterval(t);
  }, [paused, styles.length]);
  const style = styles[i];

  return (
    <figure
      className="showcase"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-label="Lash styles you can try"
    >
      <div className="showcase-glow" aria-hidden="true" />
      <div className="showcase-eye" key={style.id}>
        <StyleThumb style={style} width={340} height={176} />
      </div>
      <figcaption className="showcase-caption" aria-live="polite">
        <span className="showcase-name">{style.name}</span>
        <span className="showcase-spec">{specText(style)}</span>
      </figcaption>
      <div className="showcase-dots" role="tablist" aria-label="Choose a style to preview">
        {styles.map((s, n) => (
          <button
            key={s.id}
            type="button"
            role="tab"
            aria-selected={n === i}
            aria-label={s.name}
            className={`dot${n === i ? " is-active" : ""}`}
            onClick={() => {
              setI(n);
              setPaused(true);
            }}
          />
        ))}
      </div>
    </figure>
  );
}

const STEPS = [
  { title: "Add a selfie", text: "Upload a front-facing photo or use your camera. It never leaves your phone." },
  { title: "Try every style", text: "Natural to mega volume, drawn on your own eyes in real millimetres." },
  { title: "Book with confidence", text: "Save the look and send it to your lash artist, lash map included." },
];

// Shown on the page and repeated as FAQ structured data in index.html; keep the two in step.
export const FAQ = [
  {
    q: "What is a virtual lash try-on?",
    a: "It draws lash extension styles onto your own selfie, so you can see classic, hybrid and volume sets on your eyes before you book an appointment.",
  },
  {
    q: "Is my photo uploaded anywhere?",
    a: "No. The photo is read and drawn on in your own browser. Nothing is sent to a server, and nothing is kept after you close the page.",
  },
  {
    q: "What is the difference between classic, hybrid and volume lashes?",
    a: "Classic puts one extension on each natural lash for a soft, natural look. Volume uses a small fan of fine lashes on each one for a fuller look, and hybrid mixes the two.",
  },
  {
    q: "What is a lash map?",
    a: "A lash map is the plan your lash artist follows: the length in millimetres at each point along the eye, plus the curl and thickness. You can change it here and take it to your appointment.",
  },
  {
    q: "Is it free?",
    a: "Yes. Trying styles, adjusting the lash map and saving your look are free, with no sign-up.",
  },
  {
    q: "Can I add the try-on to my lash salon's website?",
    a: "Yes. Salons can have their own version with their name, colours and lash menu. Use the contact form on this page to ask.",
  },
];

export default function Landing({ styles, salonName, notice, onUpload, onCamera, onPickStyle, dropProps, dragOver }) {
  return (
    <div className="landing">
      <section className={`hero${dragOver ? " is-over" : ""}`} {...dropProps}>
        <div className="hero-copy">
          <p className="eyebrow">Lash extensions, previewed on you</p>
          <h1>
            See your lashes <em>before</em> you book
          </h1>
          <p className="hero-lead">
            Upload a selfie and try {styles.length} lash styles on your own eyes. Fine-tune the lash map, then take the
            look to {salonName === "Lash Try-On" ? "your lash artist" : salonName}.
          </p>
          <div className="cta-row">
            <button type="button" className="primary-btn btn-lg" onClick={onUpload}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d="M12 16V4m0 0-4.5 4.5M12 4l4.5 4.5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Upload a selfie
            </button>
            <button type="button" className="secondary-btn btn-lg" onClick={onCamera}>
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.4-2h6.2l1.4 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.8" />
              </svg>
              Use camera
            </button>
          </div>
          {notice}
          <ul className="trust-row">
            <li>
              <span className="trust-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path
                    d="M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Private: nothing is uploaded
            </li>
            <li>
              <span className="trust-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path d="M3 17h18M6 17v-3m4 3v-5m4 5v-5m4 5v-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              </span>
              Real lash maps in mm
            </li>
            <li>
              <span className="trust-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="16" height="16">
                  <path
                    d="M12 3.5l2.4 5 5.4.6-4 3.7 1.1 5.3L12 15.4 7.1 18.1l1.1-5.3-4-3.7 5.4-.6z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              Free, no sign-up
            </li>
          </ul>
          <p className="drop-hint">or drop a photo anywhere here</p>
        </div>
        <HeroShowcase styles={styles} />
      </section>

      <section className="how" aria-labelledby="how-title">
        <h2 id="how-title" className="section-title">
          How it works
        </h2>
        <ol className="how-steps">
          {STEPS.map((s, n) => (
            <li key={s.title}>
              <span className="how-no">{String(n + 1).padStart(2, "0")}</span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="gallery-strip" aria-labelledby="styles-title">
        <div className="section-head">
          <h2 id="styles-title" className="section-title">
            The lash menu
          </h2>
          <p>Tap a style to try it on your photo.</p>
        </div>
        <ul className="style-rail">
          {styles.map((s) => (
            <li key={s.id}>
              <button type="button" className="rail-card" onClick={() => onPickStyle(s.id)}>
                <StyleThumb style={s} width={150} height={78} />
                <span className="rail-name">{s.name}</span>
                <span className="rail-blurb">{s.blurb}</span>
              </button>
            </li>
          ))}
        </ul>
        {salonName === "Lash Try-On" && (
          <p className="guide-link">
            Not sure which map suits your eyes? <a href="/lash-map-guide/">See lash maps by eye shape</a>, in mm for
            almond, round, hooded and downturned eyes. Or compare{" "}
            <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>. New to this? Read{" "}
            <a href="/blog/how-to-try-on-lash-extensions-online/">how to try on lash extensions online</a>.
          </p>
        )}
      </section>

      <SalonProof />

      <section className="tips" aria-labelledby="tips-title">
        <h2 id="tips-title" className="section-title">
          For the most realistic preview
        </h2>
        <ul className="tips-list">
          <li>Face the camera straight on</li>
          <li>Eyes open, looking at the lens</li>
          <li>Soft daylight, no strong shadows</li>
          <li>No glasses, and your face filling most of the photo</li>
        </ul>
      </section>

      <section className="faq" aria-labelledby="faq-title">
        <h2 id="faq-title" className="section-title">
          Questions about lash try-on
        </h2>
        <dl className="faq-list">
          {(salonName === "Lash Try-On" ? FAQ : FAQ.slice(0, -1)).map((f) => (
            <div key={f.q} className="faq-item">
              <dt>{f.q}</dt>
              <dd>{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
