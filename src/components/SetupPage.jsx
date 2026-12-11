import { useMemo, useState } from "react";
import { LASH_STYLES } from "../lib/lashStyles.js";

// ?setup=1: a page where a salon (or you, for a salon) fills in its details and gets
// its own try-on link and website embed code. Nothing is saved on a server: the settings
// live in the link itself.

const cleanDigits = (v) => v.replace(/[^\d]/g, "");

export default function SetupPage() {
  const [f, setF] = useState({
    salon: "",
    book: "",
    accent: "#8c3b5e",
    wa: "",
    email: "",
    styles: [],
    style: "",
    demo: false,
  });
  const [copied, setCopied] = useState("");
  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const base = `${window.location.origin}${window.location.pathname}`;
  const problems = [];
  if (f.book && !/^https?:\/\/\S+\.\S+/.test(f.book)) problems.push("The booking link should start with https://");
  if (f.wa && (cleanDigits(f.wa).length < 7 || cleanDigits(f.wa).length > 15))
    problems.push("WhatsApp number: use the full number with country code, e.g. 64 21 123 4567");
  if (f.email && !/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(f.email.trim())) problems.push("The email doesn't look right");

  const { link, demoLink, embed } = useMemo(() => {
    const p = new URLSearchParams();
    if (f.salon.trim()) p.set("salon", f.salon.trim());
    if (f.book.trim()) p.set("book", f.book.trim());
    if (f.accent && f.accent.toLowerCase() !== "#8c3b5e") p.set("accent", f.accent.replace("#", ""));
    if (cleanDigits(f.wa)) p.set("wa", cleanDigits(f.wa));
    if (f.email.trim()) p.set("email", f.email.trim());
    if (f.styles.length) p.set("styles", f.styles.join(","));
    if (f.style) p.set("style", f.style);
    const q = p.toString();
    const l = `${base}${q ? `?${q}` : ""}`;
    const withParam = (extra) => `${base}?${q ? `${q}&` : ""}${extra}`;
    return {
      link: l,
      demoLink: withParam("demo=1"),
      embed: `<iframe src="${withParam("embed=1")}" style="width:100%;height:1100px;border:0" allow="camera" title="Virtual lash try-on"></iframe>`,
    };
  }, [f, base]);

  async function copy(value, label) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(label);
      setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("");
    }
  }

  function toggleStyle(id) {
    setF((s) => {
      const styles = s.styles.includes(id) ? s.styles.filter((x) => x !== id) : [...s.styles, id];
      return { ...s, styles, style: styles.length && !styles.includes(s.style) ? "" : s.style };
    });
  }

  const startOptions = f.styles.length ? LASH_STYLES.filter((s) => f.styles.includes(s.id)) : LASH_STYLES;

  return (
    <div className="app setup">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 40 40" width="40" height="40">
              <path d="M6 22c4-6 9-9 14-9s10 3 14 9c-4 6-9 9-14 9s-10-3-14-9z" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="20" cy="22" r="4.6" fill="currentColor" />
              <path
                d="M9 17.5 6.5 14M13 14.6 11.6 10.6M17.6 13.1 17 8.8M22.4 13.1 23 8.8M27 14.6l1.4-4M31 17.5l2.5-3.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <div className="brand-name">Set up your try-on</div>
            <div className="brand-sub">Your own link and website code</div>
          </div>
        </div>
      </header>
      <p className="setup-intro">
        Fill in your salon's details and your own try-on link and website code appear, ready to copy. Nothing is saved
        on a server: everything lives in the link.
      </p>

      <main className="setup-layout">
        <section className="panel">
          <div className="form-grid">
            <label className="field">
              <span className="field-label">Salon name</span>
              <input className="text-input" value={f.salon} onChange={set("salon")} maxLength={60} placeholder="Glow Lash Studio" />
            </label>
            <label className="field">
              <span className="field-label">Booking link</span>
              <input className="text-input" value={f.book} onChange={set("book")} placeholder="https://..." inputMode="url" />
            </label>
            <label className="field">
              <span className="field-label">Brand colour</span>
              <input className="color-input" type="color" value={f.accent} onChange={set("accent")} />
            </label>
            <label className="field">
              <span className="field-label">
                WhatsApp number <span className="optional">(for client requests)</span>
              </span>
              <input className="text-input" value={f.wa} onChange={set("wa")} placeholder="64 21 123 4567" inputMode="tel" />
            </label>
            <label className="field">
              <span className="field-label">
                Email <span className="optional">(for client requests)</span>
              </span>
              <input className="text-input" value={f.email} onChange={set("email")} placeholder="hello@salon.com" inputMode="email" />
            </label>
          </div>

          <div className="field">
            <span className="field-label">Styles you offer (leave empty for all {LASH_STYLES.length})</span>
            <div className="chip-row">
              {LASH_STYLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`chip${f.styles.includes(s.id) ? " is-active" : ""}`}
                  aria-pressed={f.styles.includes(s.id)}
                  onClick={() => toggleStyle(s.id)}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>
          <label className="field">
            <span className="field-label">Style shown first</span>
            <select className="text-input" value={f.style} onChange={set("style")}>
              <option value="">First in the list</option>
              {startOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          {problems.map((p) => (
            <p key={p} className="notice notice-warn">
              {p}
            </p>
          ))}
        </section>

        <section className="panel">
          <div className="field">
            <span className="field-label">Your try-on link (Instagram bio, WhatsApp, booking page)</span>
            <code className="code-box">{link}</code>
            <div className="send-actions">
              <button type="button" className="primary-btn" onClick={() => copy(link, "link")}>
                {copied === "link" ? "Copied" : "Copy link"}
              </button>
              <a className="secondary-btn" href={link} target="_blank" rel="noreferrer">
                Open it
              </a>
            </div>
          </div>
          <div className="field">
            <span className="field-label">Code for your website (Wix, Squarespace, WordPress: add an HTML/embed block)</span>
            <code className="code-box">{embed}</code>
            <button type="button" className="secondary-btn" onClick={() => copy(embed, "embed")}>
              {copied === "embed" ? "Copied" : "Copy website code"}
            </button>
          </div>
          <div className="field">
            <span className="field-label">Sample link with a "made for you" banner, for showing a salon</span>
            <code className="code-box">{demoLink}</code>
            <button type="button" className="ghost-btn" onClick={() => copy(demoLink, "demo")}>
              {copied === "demo" ? "Copied" : "Copy sample link"}
            </button>
          </div>
          <p className="section-note">
            Before/after photos and reviews are added in a salon file, which gives a short link like {base}?s=your-salon.
          </p>
        </section>
      </main>
    </div>
  );
}
