import { readFileSync } from "node:fs";
import { footerHTML } from "../src/siteFooter.js";

const FOOTER_CSS = readFileSync(new URL("../src/site-footer.css", import.meta.url), "utf8");
const TOKENS_CSS = readFileSync(new URL("../src/theme-tokens.css", import.meta.url), "utf8");

// Shared header, footer and look for the static pages (guides, blog, salons, About), so they
// match the try-on app (same tokens, fonts, brand mark and buttons as src/styles.css).
// Each generator puts SITE_CSS in its own <style> tag after the page's base styles, and uses
// siteHeader(<key of the current page>) and siteFooter() around its .wrap content.
// The mobile menu is a plain <details>, so the pages still need no JavaScript.

const BRAND_MARK = `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M5.21 16.22 4.93 16.43 4.64 16.62 4.37 16.80 4.09 16.97 3.83 17.12 3.57 17.26 3.32 17.37 3.07 17.46 2.84 17.53 2.61 17.58 2.38 17.60 2.20 17.60 2.41 17.71 2.65 17.78 2.91 17.81 3.19 17.82 3.48 17.79 3.79 17.74 4.11 17.67 4.43 17.58 4.76 17.47 5.10 17.34 5.44 17.20ZM6.66 17.45 6.37 17.74 6.09 18.02 5.81 18.27 5.54 18.51 5.28 18.72 5.02 18.90 4.77 19.06 4.54 19.18 4.30 19.28 4.08 19.34 3.86 19.36 3.68 19.35 3.89 19.45 4.13 19.50 4.40 19.51 4.68 19.48 4.98 19.40 5.30 19.29 5.62 19.14 5.95 18.97 6.28 18.77 6.62 18.55 6.96 18.31ZM7.87 18.22 7.59 18.61 7.32 18.98 7.05 19.31 6.79 19.62 6.54 19.90 6.29 20.14 6.06 20.34 5.84 20.51 5.63 20.63 5.42 20.70 5.22 20.74 5.04 20.72 5.24 20.83 5.48 20.88 5.75 20.87 6.04 20.80 6.34 20.68 6.65 20.51 6.98 20.30 7.30 20.05 7.64 19.76 7.98 19.45 8.33 19.11ZM9.45 19.00 9.21 19.51 8.97 19.98 8.74 20.42 8.52 20.83 8.31 21.19 8.10 21.50 7.91 21.76 7.73 21.97 7.57 22.12 7.41 22.21 7.24 22.26 7.09 22.24 7.26 22.36 7.48 22.40 7.74 22.36 8.00 22.24 8.28 22.05 8.57 21.81 8.86 21.51 9.16 21.16 9.47 20.77 9.78 20.35 10.10 19.88ZM11.27 19.63 11.13 20.19 11.00 20.72 10.87 21.20 10.75 21.65 10.63 22.04 10.52 22.38 10.42 22.67 10.33 22.89 10.26 23.04 10.20 23.14 10.13 23.19 10.03 23.17 10.12 23.30 10.30 23.32 10.49 23.25 10.68 23.09 10.88 22.86 11.08 22.58 11.28 22.24 11.49 21.84 11.70 21.40 11.92 20.92 12.14 20.40ZM12.67 19.95 12.60 20.61 12.54 21.22 12.48 21.79 12.43 22.31 12.38 22.77 12.33 23.17 12.30 23.50 12.27 23.76 12.25 23.93 12.26 24.01 12.29 24.06 12.21 24.04 12.24 24.17 12.42 24.18 12.56 24.06 12.69 23.86 12.83 23.59 12.97 23.25 13.11 22.84 13.26 22.37 13.41 21.85 13.56 21.28 13.71 20.67ZM14.61 20.18 14.66 20.93 14.72 21.65 14.78 22.30 14.84 22.90 14.90 23.44 14.97 23.90 15.03 24.28 15.10 24.59 15.18 24.80 15.26 24.92 15.42 24.91 15.40 24.81 15.33 24.85 15.45 24.83 15.48 24.72 15.51 24.50 15.53 24.18 15.56 23.79 15.58 23.31 15.61 22.76 15.63 22.16 15.66 21.49 15.69 20.77ZM16.22 20.19 16.40 21.00 16.58 21.77 16.77 22.48 16.95 23.12 17.13 23.70 17.31 24.20 17.49 24.61 17.67 24.93 17.86 25.16 18.05 25.28 18.24 25.24 18.31 25.11 18.18 25.15 18.14 25.09 18.08 24.95 18.01 24.71 17.93 24.37 17.84 23.94 17.75 23.43 17.65 22.84 17.56 22.17 17.46 21.45 17.36 20.67ZM18.07 20.01 18.38 20.74 18.69 21.41 18.99 22.04 19.30 22.61 19.61 23.12 19.91 23.56 20.21 23.92 20.50 24.20 20.79 24.38 21.08 24.45 21.33 24.39 21.47 24.26 21.26 24.29 21.10 24.22 20.94 24.07 20.77 23.85 20.59 23.54 20.40 23.15 20.20 22.69 20.00 22.15 19.79 21.56 19.57 20.91 19.36 20.21ZM19.92 19.61 20.47 20.46 21.01 21.26 21.55 22.00 22.09 22.67 22.62 23.26 23.14 23.77 23.65 24.18 24.15 24.49 24.64 24.68 25.09 24.75 25.51 24.67 25.79 24.52 25.41 24.57 25.05 24.51 24.68 24.34 24.31 24.06 23.92 23.69 23.51 23.23 23.09 22.68 22.66 22.04 22.22 21.34 21.77 20.56 21.32 19.73ZM21.85 18.92 22.62 19.77 23.40 20.56 24.17 21.30 24.93 21.96 25.68 22.55 26.42 23.04 27.14 23.44 27.84 23.74 28.51 23.91 29.15 23.96 29.74 23.88 30.18 23.71 29.62 23.80 29.04 23.76 28.46 23.60 27.86 23.34 27.23 22.97 26.59 22.51 25.93 21.95 25.26 21.31 24.57 20.60 23.88 19.82 23.18 18.98ZM23.51 18.14 24.41 18.83 25.32 19.46 26.22 20.05 27.11 20.58 27.99 21.03 28.85 21.42 29.70 21.72 30.52 21.92 31.31 22.03 32.06 22.02 32.76 21.91 33.28 21.72 32.61 21.81 31.92 21.79 31.21 21.67 30.48 21.45 29.73 21.14 28.97 20.75 28.18 20.29 27.39 19.76 26.58 19.16 25.76 18.51 24.94 17.81ZM25.24 16.94 26.18 17.43 27.12 17.89 28.04 18.31 28.95 18.68 29.85 19.00 30.71 19.26 31.55 19.46 32.36 19.58 33.13 19.63 33.86 19.60 34.53 19.47 35.03 19.30 34.39 19.41 33.71 19.43 33.00 19.37 32.26 19.23 31.49 19.02 30.69 18.75 29.87 18.41 29.03 18.03 28.17 17.59 27.29 17.11 26.41 16.60ZM26.51 15.92 27.62 16.30 28.72 16.65 29.80 16.98 30.86 17.26 31.90 17.49 32.90 17.68 33.87 17.80 34.79 17.87 35.67 17.86 36.49 17.78 37.25 17.61 37.80 17.41 37.08 17.54 36.31 17.59 35.50 17.57 34.65 17.48 33.75 17.32 32.82 17.10 31.85 16.83 30.86 16.52 29.83 16.16 28.79 15.76 27.73 15.33ZM4.62 15.90 5.95 17.39 7.55 18.60 9.33 19.56 11.25 20.24 13.27 20.66 15.35 20.79 17.45 20.64 19.52 20.20 21.54 19.47 23.45 18.46 25.22 17.16 26.79 15.57 26.46 15.43 24.72 16.72 22.90 17.75 21.03 18.54 19.11 19.10 17.17 19.43 15.22 19.55 13.30 19.45 11.41 19.13 9.58 18.61 7.83 17.87 6.17 16.91Z"/></svg>`;

// Pages in the header. key marks the current page.
const NAV = [
  ["home", "/", "Lash try-on"],
  ["nails", "/nails/", "Nail try-on"],
  ["maps", "/lash-map-guide/", "Lash maps"],
  ["types", "/classic-vs-hybrid-vs-volume-lashes/", "Lash types"],
  ["blog", "/blog/", "Blog"],
  ["salons", "/lash-try-on-for-salons/", "For salons"],
  ["about", "/about/", "About"],
];

// Who writes the guides (Google: show who made a page and how). Used in every guide's
// Article/BlogPosting data and in the byline under its title. The About page holds the same Person.
// Rampify tracker: cookie-free visits and conversions, no consent banner needed. The React pages load the same tag from src/lib/analytics.js.
export const RAMPIFY_TAG = `<script defer src="https://www.rampify.dev/tracker.js" data-site-id="4f1ebc2e-4013-4545-8ea4-70c8c2fe4791"></script>`;

export const AUTHOR = {
  "@type": "Person",
  "@id": "https://lashtryon.com/about/#maker",
  name: "Muhammad Anas",
  url: "https://lashtryon.com/about/",
  jobTitle: "Full-stack web and app developer, maker of Lash Try-On",
  worksFor: { "@id": "https://lashtryon.com/#org" },
};
export const PUBLISHER = {
  "@type": "Organization",
  "@id": "https://lashtryon.com/#org",
  name: "Lash Try-On",
  url: "https://lashtryon.com/",
  logo: { "@type": "ImageObject", url: "https://lashtryon.com/icon-512.png" },
};

/** Byline under a guide's title: who wrote it, then the dates text. */
export function byline(dates) {
  return `<p class="updated"><span>By <a href="/about/" rel="author">Muhammad Anas</a>, maker of Lash Try-On · ${dates}</span></p>`;
}

/** "How this guide was made" note at the end of a guide. */
export function howMade(extra = "") {
  return `<p class="how-made"><strong>How this guide was made:</strong> the lengths, curls and fan types here come from the same style settings the try-on uses to draw lashes on your selfie, so what you read matches what you see. ${extra}Lash maps are starting points: your lash artist fits them to your natural lashes.</p>`;
}

const navLinks = (active) =>
  NAV.map(([key, href, label]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${label}</a>`).join("");

export function siteHeader(active = "") {
  return `<script>if(!matchMedia("(prefers-reduced-motion: reduce)").matches)document.documentElement.classList.add("motion-ready")</script>
<a class="skip-link" href="#content">Skip to content</a>
<header class="site-head">
<div class="site-head-in">
<a class="site-brand" href="/" aria-label="Lash Try-On home"><span class="brand-mark">${BRAND_MARK}</span><span class="brand-text"><span class="brand-name">Lash Try-On</span><span class="brand-sub">Virtual lash try-on</span></span></a>
<nav class="site-nav" aria-label="Main">${navLinks(active)}</nav>
<a class="head-cta" href="/">Try it on your selfie</a>
<details class="menu"><summary aria-label="Open menu"><span></span><span></span><span></span></summary>
<nav class="menu-panel" aria-label="Main">${navLinks(active)}<a class="head-cta menu-cta" href="/">Try it on your selfie</a></nav>
</details>
</div>
</header>`;
}

// note: a short line about the page (shown above the footer, so the footer itself stays the same
// on every page). The footer HTML and CSS are shared with the try-on: src/siteFooter.js and
// src/site-footer.css.
export function siteFooter(note = "") {
  return `${note ? `<p class="page-note">${note}</p>` : ""}
<footer class="lt-foot">
${footerHTML()}
</footer>
<script src="/vendor/gsap.min.js" defer></script>
<script src="/vendor/ScrollTrigger.min.js" defer></script>
<script src="/vendor/lenis.min.js" defer></script>
<script src="/vendor/site-motion.js" defer></script>`;
}

export const SITE_CSS = `
${TOKENS_CSS}
html:not(.has-smooth-scroll){scroll-behavior:smooth}
html,body{overflow-x:clip}
body{background:radial-gradient(900px 520px at 85% -8%,color-mix(in srgb,var(--accent-2) 16%,transparent),transparent 65%),radial-gradient(760px 480px at -8% 12%,rgba(255,255,255,.7),transparent 60%),var(--bg);background-attachment:fixed;color:var(--ink);font:400 16.5px/1.7 var(--body);-webkit-font-smoothing:antialiased}
body>*{position:relative;z-index:1}
::selection{background:color-mix(in srgb,var(--accent) 22%,transparent);color:var(--ink)}
a{color:var(--accent);text-underline-offset:3px}
a:focus-visible,.btn:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:8px}
.skip-link{position:absolute;left:12px;top:-60px;z-index:30;background:var(--accent);color:var(--accent-ink);padding:8px 14px;border-radius:999px;font-weight:700;text-decoration:none}
.skip-link:focus{top:12px}

/* Header: raised bar, pressed nav track with a raised current page */
.site-head{position:sticky;top:12px;z-index:20;padding:0 16px}
.site-head-in{max-width:1192px;margin:0 auto;padding:10px 10px 10px 14px;display:flex;align-items:center;gap:14px;border-radius:24px;background:color-mix(in srgb,var(--bg) 94%,transparent);box-shadow:var(--neu-2)}
.site-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);min-width:0}
.brand-mark{flex:none;width:44px;height:44px;border-radius:15px;display:grid;place-items:center;color:var(--accent);background:var(--neu-face);box-shadow:var(--neu-1)}
.brand-mark svg{width:34px;height:34px}
.brand-text{display:grid;line-height:1}
.brand-name{font:400 27px/1 var(--display);letter-spacing:-.01em;white-space:nowrap}
.brand-sub{margin-top:3px;font-size:10.5px;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);font-weight:700;white-space:nowrap}
.site-nav{display:flex;gap:4px;margin-left:auto;padding:5px;border-radius:999px;box-shadow:var(--neu-in-1)}
.site-nav a{color:var(--ink-soft);text-decoration:none;font-weight:650;font-size:14px;padding:9px 14px;border-radius:999px;transition:color .2s,box-shadow .25s var(--ease)}
.site-nav a:hover{color:var(--ink)}
.site-nav a[aria-current]{color:var(--accent);background:var(--neu-face);box-shadow:var(--neu-1)}
.nav-glide{display:none}
.head-cta,.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:46px;padding:11px 22px;border-radius:999px;background:var(--neu-accent-face);color:var(--accent-ink);font-weight:700;font-size:15px;text-decoration:none;white-space:nowrap;box-shadow:var(--neu-accent);transition:filter .2s var(--ease),transform .15s var(--ease),box-shadow .2s}
.head-cta:hover,.btn:hover{filter:brightness(1.05);background:var(--neu-accent-face)}
.head-cta:active,.btn:active{transform:scale(.985);box-shadow:inset 3px 3px 8px rgba(0,0,0,.22)}
.menu{display:none;margin-left:auto;position:relative}
.menu summary{list-style:none;cursor:pointer;width:44px;height:44px;border-radius:15px;background:var(--neu-face);box-shadow:var(--neu-1);display:grid;align-content:center;justify-items:center;gap:4px}
.menu summary::-webkit-details-marker{display:none}
.menu[open] summary{box-shadow:var(--neu-in-1)}
.menu summary span{display:block;width:18px;height:2px;border-radius:2px;background:var(--ink);transition:transform .25s var(--ease),opacity .2s}
.menu[open] summary span:nth-child(1){transform:translateY(6px) rotate(45deg)}.menu[open] summary span:nth-child(2){opacity:0}.menu[open] summary span:nth-child(3){transform:translateY(-6px) rotate(-45deg)}
.menu-panel{position:absolute;right:0;top:calc(100% + 12px);width:min(290px,calc(100vw - 32px));display:grid;gap:4px;padding:10px;background:var(--bg);border-radius:22px;box-shadow:var(--neu-3)}
.menu-panel a{color:var(--ink-soft);text-decoration:none;font-weight:650;padding:13px 14px;font-size:16px;border-radius:14px}
.menu-panel a:hover{box-shadow:var(--neu-in-1);color:var(--ink)}
.menu-panel a[aria-current]{color:var(--accent);box-shadow:var(--neu-1)}
.menu-panel .menu-cta{margin-top:8px;color:var(--accent-ink);box-shadow:var(--neu-accent)}
.menu-panel .menu-cta:hover{color:var(--accent-ink);box-shadow:var(--neu-accent)}
@media (max-width:1180px){.site-nav{display:none}.head-cta{margin-left:auto}.menu{display:block;margin-left:0}}
@media (max-width:560px){.site-head{top:8px;padding:0 10px}.site-head-in{padding:8px 8px 8px 10px;gap:10px;border-radius:20px}.head-cta{display:none}.menu{margin-left:auto}.brand-mark{width:38px;height:38px;border-radius:13px}.brand-name{font-size:22px}.brand-sub{display:none}.menu-panel .menu-cta{display:flex}}
@media (min-width:561px){.menu-panel .menu-cta{display:none}}

/* Page */
.wrap{max-width:920px;padding:0 24px}
main{padding:10px 0 20px}
.crumbs{font-size:.84rem;margin:36px 0 0;color:var(--muted)}
.crumbs a{color:var(--muted);text-decoration:none}.crumbs a:hover{color:var(--accent);text-decoration:underline}
.eyebrow{display:inline-flex;align-items:center;gap:10px;margin:28px 0 0;padding:8px 16px 8px 10px;border-radius:999px;background:var(--neu-face);box-shadow:var(--neu-1);color:var(--ink-soft);font-size:13.5px;font-weight:700}
.eyebrow::before{content:"";width:22px;height:22px;border-radius:50%;background:var(--neu-accent-face);box-shadow:inset -2px -2px 5px rgba(0,0,0,.18),2px 2px 6px var(--lo)}
.crumbs+main .eyebrow,.crumbs+main h1{margin-top:20px}
h1{font:400 clamp(2.9rem,7.4vw,5rem)/.98 var(--display);letter-spacing:-.025em;margin:.3em 0 .35em;text-wrap:balance;color:var(--ink)}
h1 em,h2 em{color:var(--accent)}
h2{font:400 clamp(2rem,4.4vw,2.9rem)/1.04 var(--display);letter-spacing:-.015em;color:var(--ink);margin:0 0 .45em}
h3{font-family:var(--body);font-weight:750;letter-spacing:-.01em;color:var(--ink)}
.lead{font-size:1.2rem;line-height:1.65;color:var(--muted);max-width:60ch;text-wrap:pretty}
.updated{display:inline-flex;align-items:center;gap:8px;font-size:.84rem;color:var(--muted);border-radius:999px;padding:7px 14px;margin:6px 0 8px;box-shadow:var(--neu-in-1)}
.updated a{color:var(--ink);font-weight:700;text-decoration-color:color-mix(in srgb,var(--accent) 50%,transparent)}
.how-made{margin:32px 0 0;padding:18px 22px;border-radius:22px;box-shadow:var(--neu-in-1);font-size:.95rem}
p,li{text-wrap:pretty}
p,li,dd{color:var(--ink-soft)}
strong{color:var(--ink)}
.panel{background:var(--bg);border:0;border-radius:32px;padding:30px;box-shadow:var(--neu-2);margin:36px 0}
@media (max-width:560px){.panel{padding:22px 16px;border-radius:26px}.wrap{padding:0 18px}}
table{border-collapse:separate;border-spacing:0}
.table-scroll{border:0;border-radius:var(--r-md);box-shadow:var(--neu-in-1);overflow-x:auto;padding:4px}
.panel .table-scroll{box-shadow:var(--neu-in-1)}
th,td{padding:12px 12px;border-bottom:1px solid var(--line)}
thead th{color:var(--muted);font-weight:800}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:color-mix(in srgb,var(--accent) 4%,transparent)}
.mm-cell,.spec,svg .mm{color:var(--accent);fill:var(--accent)}
.map-card,.facts div,.related a,.posts li,.features li{background:var(--bg);border:0;border-radius:24px;box-shadow:var(--neu-1);transition:box-shadow .3s var(--ease),transform .3s var(--ease)}
.related a:hover,.posts li:hover,.features li:hover,.map-card:hover{box-shadow:var(--neu-2);transform:translateY(-1px)}
.note{background:var(--bg);color:var(--ink-soft);border:0;border-radius:18px;box-shadow:var(--neu-in-1);padding:14px 18px}
code,kbd{background:var(--bg);box-shadow:var(--neu-in-1);border-radius:8px;padding:2px 7px}
.cta{position:relative;overflow:hidden;text-align:center;color:var(--ink);background:radial-gradient(600px 280px at 50% 0%,color-mix(in srgb,var(--accent-2) 20%,transparent),transparent 70%),var(--bg);border:0;border-radius:40px;padding:56px 26px;margin:64px 0;box-shadow:var(--neu-3)}
.cta h2{color:var(--ink);font-size:clamp(2.2rem,5vw,3.2rem)}
.cta p{color:var(--muted);margin:0 auto 20px}
.cta .btn{min-height:56px;padding:15px 30px;font-size:1rem}
.cta .btn:hover{background:var(--neu-accent-face)}
.faq dl{margin:0}
.faq dt{font-size:1.05rem;font-weight:750;color:var(--ink);margin-top:0;padding-top:20px;border-top:1px solid var(--line)}
.faq dd{padding-bottom:20px;margin:6px 0 0;color:var(--muted)}
.faq dl dd:last-of-type{border-bottom:0}
.panel .faq dt:first-child,dl.faq dt:first-child{border-top:0;padding-top:4px}
html.motion-ready main{opacity:0;animation:motion-fallback 0s 2.5s forwards}@keyframes motion-fallback{to{opacity:1}}
html.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-stopped{overflow:clip}

/* Note about the page, just above the footer */
.page-note{max-width:920px;margin:56px auto 0;padding:0 24px;color:var(--muted);font-size:.92rem}
/* Footer (shared with the try-on) */
${FOOTER_CSS}`;
