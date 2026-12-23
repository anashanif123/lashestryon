import { readFileSync } from "node:fs";
import { footerHTML } from "../src/siteFooter.js";

const FOOTER_CSS = readFileSync(new URL("../src/site-footer.css", import.meta.url), "utf8");
const TOKENS_CSS = readFileSync(new URL("../src/theme-tokens.css", import.meta.url), "utf8");

// Shared header, footer and look for the static pages (guides, blog, salons, About), so they
// match the try-on app (same tokens, fonts, brand mark and buttons as src/styles.css).
// Each generator puts SITE_CSS in its own <style> tag after the page's base styles, and uses
// siteHeader(<key of the current page>) and siteFooter() around its .wrap content.
// The mobile menu is a plain <details>, so the pages still need no JavaScript.

const BRAND_MARK = `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M6 22c4-6 9-9 14-9s10 3 14 9c-4 6-9 9-14 9s-10-3-14-9z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="20" cy="22" r="4.6" fill="currentColor"/><path d="M9 17.5 6.5 14M13 14.6 11.6 10.6M17.6 13.1 17 8.8M22.4 13.1 23 8.8M27 14.6l1.4-4M31 17.5l2.5-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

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
.brand-mark svg{width:28px;height:28px}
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
