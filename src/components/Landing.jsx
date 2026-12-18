import { useMemo, useRef } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Camera01Icon,
  CloudUploadIcon,
  RulerIcon,
  SlidersHorizontalIcon,
  SquareLock02Icon,
  SentIcon,
  ArrowRight02Icon,
} from "@hugeicons/core-free-icons";
import { StyleThumb } from "./StylePicker.jsx";
import SalonProof from "./SalonProof.jsx";
import CountUp from "./CountUp.jsx";
import Reveal from "./Reveal.jsx";
import CardSwap, { Card } from "./rb/CardSwap.jsx";
import MagicBento from "./rb/MagicBento.jsx";
import Magnet from "./rb/Magnet.jsx";
import StarBorder from "./rb/StarBorder.jsx";
import ShinyText from "./rb/ShinyText.jsx";
import SplitText from "./rb/SplitText.jsx";
import SpotlightCard from "./rb/SpotlightCard.jsx";
import ScrollReveal from "./rb/ScrollReveal.jsx";
import { specText } from "../lib/lashStyles.js";

const ACCENT = "#ff6b9a";

// A drawn eye on a skin-tone plate, so the black lashes read on the dark page.
function SkinPlate({ style, width, height, className = "" }) {
  return (
    <div className={`skin-plate ${className}`}>
      <StyleThumb style={style} width={width} height={height} />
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

function bentoItems(styles, onUpload) {
  const pick = (id) => styles.find((s) => s.id === id) || styles[0];
  const volume = pick("volume");
  const cat = pick("cat-eye");
  return [
    {
      id: "selfie",
      label: "Start",
      icon: <Icon icon={CloudUploadIcon} size={16} />,
      visual: (
        <div className="bento-drop">
          <Icon icon={CloudUploadIcon} size={30} />
          <span>Drop a photo</span>
        </div>
      ),
      title: "Add a selfie",
      description: "Upload a front-facing photo or use your camera.",
      onClick: onUpload,
    },
    {
      id: "styles",
      label: `${styles.length} styles`,
      colSpan: 2,
      rowSpan: 2,
      visual: (
        <div className="bento-eyes">
          <SkinPlate style={volume} width={300} height={156} />
          <span className="bento-eyes-name">{volume.name}</span>
        </div>
      ),
      title: "Try every style on your eyes",
      description: "Natural to mega volume, drawn on your own photo.",
    },
    {
      id: "mm",
      label: "Real mm",
      icon: <Icon icon={RulerIcon} size={16} />,
      visual: (
        <div className="bento-map">
          {cat.map.map((m, i) => (
            <span key={i} style={{ "--h": `${m * 5}px` }}>
              <i />
              {m}
            </span>
          ))}
        </div>
      ),
      title: "Sized to your iris",
      description: "So 12 mm on screen looks like 12 mm on you.",
    },
    {
      id: "tune",
      label: "Lash map",
      icon: <Icon icon={SlidersHorizontalIcon} size={16} />,
      visual: (
        <div className="bento-tune" aria-hidden="true">
          {["C", "CC", "D"].map((c, i) => (
            <span key={c} className={i === 1 ? "is-on" : ""}>
              {c}
            </span>
          ))}
          <i style={{ "--p": "62%" }} />
        </div>
      ),
      title: "Tune every point",
      description: "Change the length at 5 points, then the curl and thickness.",
    },
    {
      id: "private",
      label: "Private",
      icon: <Icon icon={SquareLock02Icon} size={16} />,
      visual: (
        <div className="bento-lock">
          <Icon icon={SquareLock02Icon} size={40} />
        </div>
      ),
      title: "Your photo stays on your phone",
      description: "Nothing is uploaded, and nothing is kept.",
    },
    {
      id: "send",
      label: "Book",
      icon: <Icon icon={SentIcon} size={16} />,
      colSpan: 4,
      visual: (
        <div className="bento-ticket">
          <SkinPlate style={cat} width={150} height={78} />
          <div>
            <strong>{cat.name}</strong>
            <span>{specText(cat)}</span>
          </div>
        </div>
      ),
      title: "Send the look to your lash artist",
      description: "Save the style with its lash map, curl and thickness, then share it before your appointment.",
    },
  ];
}

export default function Landing({ styles, salonName, notice, onUpload, onCamera, onPickStyle, dropProps, dragOver }) {
  const mainSite = salonName === "Lash Try-On";
  const showcase = styles.slice(0, 6);
  const faq = mainSite ? FAQ : FAQ.slice(0, -1);
  // Stable reference: MagicBento re-measures whenever its items change.
  const uploadRef = useRef(onUpload);
  uploadRef.current = onUpload;
  const bento = useMemo(() => bentoItems(styles, () => uploadRef.current()), [styles]);

  return (
    <div className="landing lx">
      <section className={`lx-hero${dragOver ? " is-over" : ""}`} {...dropProps}>
        <div className="lx-hero-glow" aria-hidden="true" />
        <div className="lx-hero-copy">
          <p className="lx-pill">
            <ShinyText text="Lash extensions, previewed on you" color="#b9adb5" shineColor="#ffffff" speed={3} />
          </p>
          <SplitText
            tag="h1"
            className="lx-title"
            text="Try on lashes before you book."
            splitType="words"
            effect="wave"
            delay={70}
            duration={1.1}
            textAlign="left"
            trigger="load"
          />
          <p className="lx-lead">
            A free virtual lash try-on: try {styles.length} lash extension styles on your own selfie, in real
            millimetres, then take the look to{" "}
            {mainSite ? "your lash artist" : salonName}.
          </p>
          <div className="lx-cta">
            <Magnet padding={60} magnetStrength={4}>
              <StarBorder
                className="lx-primary"
                onClick={onUpload}
                color={ACCENT}
                radius={999}
                thickness={1.5}
                duration={3.6}
                backgroundColor="var(--accent)"
                textColor="var(--accent-ink)"
              >
                <Icon icon={CloudUploadIcon} />
                Upload a selfie
              </StarBorder>
            </Magnet>
            <button type="button" className="lx-secondary" onClick={onCamera}>
              <Icon icon={Camera01Icon} />
              Use camera
            </button>
          </div>
          {notice}
        </div>

        <div className="lx-hero-visual">
          <CardSwap width={380} height={300} cardDistance={46} verticalDistance={54} delay={3600} cardRadius={26} dim={0.55}>
            {showcase.map((s) => (
              <Card key={s.id} className="lx-swap-card">
                <SkinPlate style={s} width={300} height={156} />
                <div className="lx-swap-meta">
                  <strong>{s.name}</strong>
                  <span>{specText(s)}</span>
                </div>
              </Card>
            ))}
          </CardSwap>
        </div>
      </section>

      <Reveal as="ul" className="lx-stats">
        <li>
          <CountUp to={styles.length} className="lx-stat-num" />
          <span>lash styles to try</span>
        </li>
        <li>
          <CountUp to={5} className="lx-stat-num" />
          <span>mapping points in mm</span>
        </li>
        <li>
          <span className="lx-stat-num">0</span>
          <span>photos uploaded</span>
        </li>
      </Reveal>

      <div className="lx-marquee" aria-hidden="true">
        <div className="lx-marquee-track">
          {[0, 1].map((copy) => (
            <ul key={copy} className="lx-marquee-list">
              {styles.map((st) => (
                <li key={st.id} className="lx-marquee-item">
                  {st.name}
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <section className="lx-section" aria-labelledby="how-title">
        <Reveal className="lx-head">
          <h2 id="how-title">How it works</h2>
          <p>From selfie to lash map in about a minute.</p>
        </Reveal>
        <MagicBento
          items={bento}
          columns={4}
          rowHeight={210}
          gap={14}
          radius={26}
          glowColor={ACCENT}
          enableTilt={false}
          particleCount={0}
          textAutoHide={false}
        />
      </section>

      <section className="lx-section" aria-labelledby="styles-title">
        <Reveal className="lx-head">
          <h2 id="styles-title">The lash menu</h2>
          <p>Tap a style to try it on your photo.</p>
        </Reveal>
        <Reveal as="ul" className="lx-menu" stagger={0.04}>
          {styles.map((s) => (
            <li key={s.id}>
              <SpotlightCard className="lx-menu-card" spotlightColor="rgba(255, 107, 154, 0.22)">
                <button type="button" onClick={() => onPickStyle(s.id)}>
                  <SkinPlate style={s} width={200} height={104} />
                  <span className="lx-menu-name">
                    {s.name}
                    <Icon icon={ArrowRight02Icon} size={16} />
                  </span>
                  <span className="lx-menu-blurb">{s.blurb}</span>
                </button>
              </SpotlightCard>
            </li>
          ))}
        </Reveal>
        {mainSite && (
          <p className="lx-guides">
            Not sure which map suits your eyes? See <a href="/lash-map-guide/">lash maps by eye shape</a>, compare{" "}
            <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>, or read{" "}
            <a href="/blog/how-to-try-on-lash-extensions-online/">how to try on lash extensions online</a>.
          </p>
        )}
      </section>

      <SalonProof />

      <section className="lx-statement" aria-label="Privacy">
        <ScrollReveal baseOpacity={0.14} enableBlur={false} baseRotation={0} textClassName="lx-statement-text">
          Your photo is read and drawn on inside your own browser. Nothing is uploaded, and nothing is kept when you
          close the page.
        </ScrollReveal>
      </section>

      <section className="lx-section lx-split" aria-labelledby="tips-title">
        <Reveal className="lx-head">
          <h2 id="tips-title">For the most realistic preview</h2>
          <p>Four things help the drawn lashes sit right on your eyes.</p>
        </Reveal>
        <Reveal as="ol" className="lx-tips">
          <li>Face the camera straight on</li>
          <li>Eyes open, looking at the lens</li>
          <li>Soft daylight, no strong shadows</li>
          <li>No glasses, face filling most of the photo</li>
        </Reveal>
      </section>

      <section className="lx-section" aria-labelledby="faq-title">
        <Reveal className="lx-head">
          <h2 id="faq-title">Questions about lash try-on</h2>
        </Reveal>
        <Reveal className="lx-faq" stagger={0.05}>
          {faq.map((f, i) => (
            <details key={f.q} open={i === 0}>
              <summary>
                {f.q}
                <span className="lx-faq-plus" aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </Reveal>
      </section>

      <Reveal as="section" className="lx-final" aria-labelledby="final-title">
        <h2 id="final-title">Ready to see your lashes?</h2>
        <p>It takes one selfie and about a minute. Free, with no sign-up.</p>
        <Magnet padding={60} magnetStrength={4}>
          <StarBorder
            className="lx-primary"
            onClick={onUpload}
            color={ACCENT}
            radius={999}
            thickness={1.5}
            duration={3.6}
            backgroundColor="var(--accent)"
            textColor="var(--accent-ink)"
          >
            <Icon icon={CloudUploadIcon} />
            Upload a selfie
          </StarBorder>
        </Magnet>
      </Reveal>
    </div>
  );
}
