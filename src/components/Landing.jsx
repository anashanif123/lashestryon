import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Camera01Icon,
  CloudUploadIcon,
  RulerIcon,
  SlidersHorizontalIcon,
  SquareLock02Icon,
  SentIcon,
  ArrowRight02Icon,
  PaintBrush01Icon,
} from "@hugeicons/core-free-icons";
import { StyleThumb } from "./StylePicker.jsx";
import SalonProof from "./SalonProof.jsx";
import CountUp from "./CountUp.jsx";
import Reveal from "./Reveal.jsx";
import { specText } from "../lib/lashStyles.js";

// A drawn eye on a soft skin-tone plate, so the lashes read clearly on the page.
function SkinPlate({ style, width, height, className = "", bare = false }) {
  return (
    <div className={`skin-plate ${className}`}>
      <StyleThumb style={style} width={width} height={height} bare={bare} />
    </div>
  );
}

const Icon = ({ icon, size = 20 }) => <HugeiconsIcon icon={icon} size={size} strokeWidth={1.6} />;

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

const HERO_STYLES = ["natural", "hybrid", "volume", "cat-eye", "wispy"];

// The hero's preview: a before/after of a drawn eye that sweeps by itself until someone drags it,
// with a few styles to switch between.
function HeroPreview({ styles }) {
  const list = HERO_STYLES.map((id) => styles.find((s) => s.id === id)).filter(Boolean);
  const shown = list.length ? list : styles.slice(0, 4);
  const [i, setI] = useState(0);
  const [auto, setAuto] = useState(true);
  const [cut, setCut] = useState(null); // null: the sweep runs
  useEffect(() => {
    if (!auto || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const t = window.setInterval(() => setI((n) => (n + 1) % shown.length), 4200);
    return () => window.clearInterval(t);
  }, [auto, shown.length]);
  const s = shown[i] || styles[0];
  const max = Math.max(...(s.map || [1]));
  return (
    <div className="nx-device">
      <div className="nx-device-top">
        <span className="nx-dot" />
        <span className="nx-device-label">Live preview</span>
        <span className="nx-device-tag">{s.name}</span>
      </div>
      <div className={`nx-compare${cut === null ? " is-auto" : ""}`} style={cut === null ? undefined : { "--cut": cut / 100 }}>
        <SkinPlate style={s} width={440} height={228} bare className="nx-compare-before" />
        <SkinPlate key={s.id} style={s} width={440} height={228} className="nx-compare-after" />
        <span className="nx-compare-line" aria-hidden="true">
          <span className="nx-compare-knob" />
        </span>
        <span className="nx-compare-tag is-before" aria-hidden="true">
          Before
        </span>
        <span className="nx-compare-tag is-after" aria-hidden="true">
          After
        </span>
        <input
          type="range"
          min="0"
          max="100"
          value={cut ?? 50}
          aria-label="Compare without and with lashes"
          onChange={(e) => {
            setAuto(false);
            setCut(Number(e.target.value));
          }}
        />
      </div>
      <div className="nx-device-chips" role="group" aria-label="Preview a style">
        {shown.map((st, n) => (
          <button
            key={st.id}
            type="button"
            className={n === i ? "is-on" : ""}
            aria-pressed={n === i}
            onClick={() => {
              setAuto(false);
              setI(n);
            }}
          >
            {st.name}
          </button>
        ))}
      </div>
      <div className="nx-float nx-float-map" aria-hidden="true">
        <span className="nx-float-k">Lash map</span>
        <span className="nx-bars">
          {(s.map || []).map((m, n) => (
            <span key={n} style={{ "--h": `${Math.round((m / max) * 38)}px` }}>
              <i />
              {m}
            </span>
          ))}
        </span>
        <span className="nx-float-v">mm, inner to outer</span>
      </div>
      <div className="nx-float nx-float-lock" aria-hidden="true">
        <Icon icon={SquareLock02Icon} size={18} />
        <span>Stays on your phone</span>
      </div>
      <div className="nx-float nx-float-spec" aria-hidden="true">
        <span className="nx-float-k">Set</span>
        <span className="nx-float-v">{specText(s).split(" · ").slice(1, 3).join(" · ")}</span>
      </div>
    </div>
  );
}

const FEATURES = [
  [RulerIcon, "Sized to your iris", "Lengths are scaled to your eye, so 12 mm on screen looks like 12 mm on you."],
  [SlidersHorizontalIcon, "Tune every point", "Change the length at 5 mapping points, then the curl and the thickness."],
  [SquareLock02Icon, "Private by design", "Your photo is read inside your own browser. Nothing is uploaded or kept."],
  [SentIcon, "Send it to your artist", "Save the look with its lash map, curl and thickness, and share it before you book."],
];

export default function Landing({ styles, salonName, notice, onUpload, onCamera, onPickStyle, dropProps, dragOver }) {
  const mainSite = salonName === "Lash Try-On";
  const faq = mainSite ? FAQ : FAQ.slice(0, -1);

  return (
    <div className="landing nx">
      <section className={`nx-hero${dragOver ? " is-over" : ""}`} {...dropProps}>
        <div className="nx-hero-bg" aria-hidden="true">
          <span className="nx-orb nx-orb-1" />
          <span className="nx-orb nx-orb-2" />
          <span className="nx-ring" />
        </div>
        <div className="nx-hero-copy">
          <p className="nx-eyebrow">
            <span className="nx-eyebrow-dot" aria-hidden="true" />
            Free · no sign-up · private
          </p>
          <h1 className="nx-title">
            Try on lashes <span className="nx-title-br">
              <em>before</em> you book.
            </span>
          </h1>
          <p className="nx-lead">
            A free virtual lash try-on and eyelash simulator: try {styles.length} lash extension styles on your own selfie, in real
            millimetres, then take the look to {mainSite ? "your lash artist" : salonName}.
          </p>
          <div className="nx-cta">
            <button type="button" className="nx-btn nx-btn-primary" onClick={onUpload}>
              <Icon icon={CloudUploadIcon} />
              Upload a selfie
            </button>
            <button type="button" className="nx-btn" onClick={onCamera}>
              <Icon icon={Camera01Icon} />
              Use camera
            </button>
          </div>
          {notice}
          <ul className="nx-checks">
            <li>No app to install</li>
            <li>No sign-up</li>
            <li>Your photo never leaves your phone</li>
          </ul>
        </div>
        <div className="nx-hero-visual">
          <HeroPreview styles={styles} />
        </div>
        <ul className="nx-stats">
          <li>
            <CountUp to={styles.length} className="nx-stat-num" />
            <span>lash styles to try</span>
          </li>
          <li>
            <CountUp to={5} className="nx-stat-num" />
            <span>mapping points in mm</span>
          </li>
          <li>
            <span className="nx-stat-num">0</span>
            <span>photos uploaded</span>
          </li>
        </ul>
      </section>

      <section className="nx-section" aria-labelledby="how-title">
        <Reveal className="nx-head">
          <p className="nx-kicker">How it works</p>
          <h2 id="how-title">From selfie to lash map in about a minute.</h2>
        </Reveal>
        <Reveal as="ol" className="nx-steps" stagger={0.06}>
          <li>
            <span className="nx-step-no">1</span>
            <h3>Add a selfie</h3>
            <p>Upload a front-facing photo or use your camera. Good light helps.</p>
          </li>
          <li>
            <span className="nx-step-no">2</span>
            <h3>Try every style</h3>
            <p>Natural to mega volume, drawn on your own eyes at real lengths.</p>
          </li>
          <li>
            <span className="nx-step-no">3</span>
            <h3>Take it to your artist</h3>
            <p>Save the look with its lash map and send it before your appointment.</p>
          </li>
        </Reveal>
      </section>

      <section className="nx-section" aria-labelledby="styles-title">
        <Reveal className="nx-head">
          <p className="nx-kicker">The lash menu</p>
          <h2 id="styles-title">Tap a style to try it on your photo.</h2>
        </Reveal>
        <Reveal as="ul" className="nx-menu" stagger={0.04}>
          {styles.map((s) => (
            <li key={s.id}>
              <button type="button" className="nx-menu-card" onClick={() => onPickStyle(s.id)}>
                <SkinPlate style={s} width={220} height={114} />
                <span className="nx-menu-name">
                  {s.name}
                  <Icon icon={ArrowRight02Icon} size={16} />
                </span>
                <span className="nx-menu-spec">{specText(s)}</span>
                <span className="nx-menu-blurb">{s.blurb}</span>
              </button>
            </li>
          ))}
        </Reveal>
        {mainSite && (
          <p className="nx-guides">
            Not sure which map suits your eyes? See <a href="/lash-map-guide/">lash maps by eye shape</a>, compare{" "}
            <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>, or read{" "}
            <a href="/blog/how-to-try-on-lash-extensions-online/">how to try on lash extensions online</a>.
          </p>
        )}
      </section>

      <section className="nx-section" aria-labelledby="why-title">
        <Reveal className="nx-head">
          <p className="nx-kicker">Why it looks real</p>
          <h2 id="why-title">Made with lash artists' numbers, not filters.</h2>
        </Reveal>
        <Reveal as="ul" className="nx-features" stagger={0.05}>
          {FEATURES.map(([icon, title, text]) => (
            <li key={title}>
              <span className="nx-feature-icon">
                <Icon icon={icon} size={22} />
              </span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </Reveal>
      </section>

      {mainSite && (
        <Reveal as="section" className="nx-nails" aria-labelledby="nails-title">
          <div>
            <p className="nx-kicker">New</p>
            <h2 id="nails-title">Nail try-on, on your own hand.</h2>
            <p>Try polish colours, nail art, shapes and lengths on a photo of your hand or with your camera.</p>
          </div>
          <a className="nx-btn nx-btn-primary" href="/nails/">
            <Icon icon={PaintBrush01Icon} />
            Try nail colours
          </a>
        </Reveal>
      )}

      <SalonProof />

      <section className="nx-section nx-split" aria-labelledby="tips-title">
        <Reveal className="nx-head">
          <p className="nx-kicker">Photo tips</p>
          <h2 id="tips-title">For the most realistic preview</h2>
          <p>Four things help the drawn lashes sit right on your eyes.</p>
        </Reveal>
        <Reveal as="ol" className="nx-tips">
          <li>Face the camera straight on</li>
          <li>Eyes open, looking at the lens</li>
          <li>Soft daylight, no strong shadows</li>
          <li>No glasses, face filling most of the photo</li>
        </Reveal>
      </section>

      <section className="nx-section" aria-labelledby="faq-title">
        <Reveal className="nx-head">
          <p className="nx-kicker">FAQ</p>
          <h2 id="faq-title">Questions about lash try-on</h2>
        </Reveal>
        <Reveal className="nx-faq" stagger={0.05}>
          {faq.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                {f.q}
                <span className="nx-faq-plus" aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <Reveal as="section" className="nx-final" aria-labelledby="final-title">
        <h2 id="final-title">Ready to see your lashes?</h2>
        <p>It takes one selfie and about a minute. Free, with no sign-up.</p>
        <button type="button" className="nx-btn nx-btn-primary nx-btn-lg" onClick={onUpload}>
          <Icon icon={CloudUploadIcon} />
          Upload a selfie
        </button>
      </Reveal>
    </div>
  );
}
