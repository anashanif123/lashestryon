import { readFileSync } from "node:fs";
import { footerHTML } from "../src/siteFooter.js";

const FOOTER_CSS = readFileSync(new URL("../src/site-footer.css", import.meta.url), "utf8");

// Shared header, footer and look for the static pages (guides, blog, salons, About), so they
// match the try-on app (same tokens, fonts, brand mark and buttons as src/styles.css).
// Each generator puts SITE_CSS in its own <style> tag after the page's base styles, and uses
// siteHeader(<key of the current page>) and siteFooter() around its .wrap content.
// The mobile menu is a plain <details>, so the pages still need no JavaScript.

const BRAND_MARK = `<svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><path d="M6 22c4-6 9-9 14-9s10 3 14 9c-4 6-9 9-14 9s-10-3-14-9z" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="20" cy="22" r="4.6" fill="currentColor"/><path d="M9 17.5 6.5 14M13 14.6 11.6 10.6M17.6 13.1 17 8.8M22.4 13.1 23 8.8M27 14.6l1.4-4M31 17.5l2.5-3.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;

// Pages in the header. key marks the current page.
const NAV = [
  ["maps", "/lash-map-guide/", "Lash maps"],
  ["types", "/classic-vs-hybrid-vs-volume-lashes/", "Lash types"],
  ["blog", "/blog/", "Blog"],
  ["salons", "/lash-try-on-for-salons/", "For salons"],
  ["about", "/about/", "About"],
];

// Who writes the guides (Google: show who made a page and how). Used in every guide's
// Article/BlogPosting data and in the byline under its title. The About page holds the same Person.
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
:root{color-scheme:dark;--display:"Geist",system-ui,sans-serif;--body:"Geist","Helvetica Neue",Arial,sans-serif;--bg:#09080b;--panel:#141218;--panel-2:#1b1820;--ink:#f5f1f4;--ink-soft:#d6ced4;--muted:#a69ca5;--line:rgba(255,255,255,.08);--line-strong:rgba(255,255,255,.16);--accent:#ff6b9a;--accent-ink:#1c0710;--accent-soft:rgba(255,107,154,.14);--gold:#ff9ab9;--bg-deep:#0e0c11;--r-lg:26px;--r-md:18px;--shadow-sm:0 2px 10px rgba(0,0,0,.35);--shadow-md:0 14px 36px rgba(0,0,0,.45);--shadow-lg:0 30px 80px rgba(0,0,0,.6);--ease:cubic-bezier(.22,1,.36,1)}
html:not(.has-smooth-scroll){scroll-behavior:smooth}
body{background:radial-gradient(1100px 620px at 78% -12%,rgba(255,107,154,.13),transparent 62%),radial-gradient(900px 560px at -10% 8%,rgba(150,110,255,.07),transparent 60%),var(--bg);color:var(--ink);font-family:var(--body);-webkit-font-smoothing:antialiased;font-size:16.5px}
body>*{position:relative;z-index:1}
::selection{background:rgba(255,107,154,.35);color:#fff}
a{color:var(--accent)}
.skip-link{position:absolute;left:12px;top:-60px;z-index:30;background:var(--accent);color:var(--accent-ink);padding:8px 14px;border-radius:999px;font-weight:600;text-decoration:none}
.skip-link:focus{top:12px}

/* Header: floating glass bar with a pill nav, like the try-on */
.site-head{position:sticky;top:12px;z-index:20;padding:0 16px}
.site-head-in{max-width:1180px;margin:0 auto;padding:10px 10px 10px 14px;display:flex;align-items:center;gap:16px;border-radius:22px;background:rgba(14,12,17,.62);border:1px solid var(--line);-webkit-backdrop-filter:blur(18px) saturate(1.5);backdrop-filter:blur(18px) saturate(1.5);box-shadow:0 20px 50px -28px rgba(0,0,0,.9)}
.site-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);min-width:0}
.brand-mark{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:var(--accent);background:rgba(255,107,154,.1);border:1px solid rgba(255,107,154,.25)}
.brand-mark svg{width:26px;height:26px}
.brand-text{display:grid;line-height:1}
.brand-name{font-size:19px;font-weight:650;letter-spacing:-.03em;white-space:nowrap}
.brand-sub{margin-top:4px;font-size:10px;letter-spacing:.12em;text-transform:uppercase;color:var(--muted);font-weight:600;white-space:nowrap}
.site-nav{position:relative;display:flex;gap:2px;margin-left:auto;padding:4px;border-radius:999px;background:rgba(38,35,46,.66);border:1px solid rgba(255,255,255,.08)}
.site-nav a{position:relative;z-index:1;color:rgba(244,244,245,.66);text-decoration:none;font-weight:550;font-size:14px;padding:8px 15px;border-radius:999px;transition:color .25s var(--ease)}
.site-nav a:hover{color:#fff}
.site-nav a[aria-current]{color:#121016;background:linear-gradient(180deg,#fff 0%,#ebebf0 100%);box-shadow:inset 0 1px 0 rgba(255,255,255,.9),0 6px 16px -6px rgba(0,0,0,.6)}
.nav-glide{position:absolute;z-index:0;top:4px;bottom:4px;left:0;width:0;border-radius:999px;background:rgba(255,255,255,.08);opacity:0;transition:transform .45s var(--ease),width .45s var(--ease),opacity .25s}
.head-cta{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:9px 18px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-weight:650;font-size:14.5px;text-decoration:none;white-space:nowrap;box-shadow:0 12px 30px -12px var(--accent),inset 0 1px 0 rgba(255,255,255,.4);transition:filter .2s var(--ease),transform .15s var(--ease)}
.head-cta:hover{filter:brightness(1.06)}.head-cta:active{transform:scale(.98)}
.menu{display:none;margin-left:auto}
.menu summary{list-style:none;cursor:pointer;width:44px;height:44px;border-radius:14px;border:1px solid var(--line-strong);background:rgba(255,255,255,.05);display:grid;align-content:center;justify-items:center;gap:4px}
.menu summary::-webkit-details-marker{display:none}
.menu summary span{display:block;width:18px;height:2px;border-radius:2px;background:var(--ink);transition:transform .25s var(--ease),opacity .2s}
.menu[open] summary span:nth-child(1){transform:translateY(6px) rotate(45deg)}.menu[open] summary span:nth-child(2){opacity:0}.menu[open] summary span:nth-child(3){transform:translateY(-6px) rotate(-45deg)}
.menu-panel{position:absolute;left:16px;right:16px;top:calc(100% + 8px);display:grid;gap:2px;padding:10px;background:rgba(20,18,24,.96);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);border:1px solid var(--line-strong);border-radius:22px;box-shadow:var(--shadow-lg)}
.menu-panel a{color:var(--ink-soft);text-decoration:none;font-weight:550;padding:13px 14px;font-size:16px;border-radius:14px}
.menu-panel a:hover{background:rgba(255,255,255,.06);color:#fff}
.menu-panel a[aria-current]{color:var(--accent)}
.menu-panel .menu-cta{margin-top:6px;color:var(--accent-ink);justify-content:center}
.menu-panel .menu-cta:hover{color:var(--accent-ink);background:var(--accent)}
@media (max-width:1020px){.site-nav{display:none}.head-cta{margin-left:auto}.menu{display:block;margin-left:0}}
@media (max-width:560px){.site-head{top:8px;padding:0 10px}.site-head-in{padding:8px 8px 8px 10px;gap:10px;border-radius:18px}.head-cta{display:none}.menu{margin-left:auto}.brand-mark{width:36px;height:36px}.brand-name{font-size:17px}.brand-sub{display:none}.menu-panel .menu-cta{display:flex}}
@media (min-width:561px){.menu-panel .menu-cta{display:none}}

/* Page */
.wrap{max-width:900px;padding:0 24px}
main{padding:10px 0 20px}
.crumbs{font-size:.84rem;margin:34px 0 0;letter-spacing:.01em;color:var(--muted)}
.crumbs a{color:var(--muted);text-decoration:none}.crumbs a:hover{color:var(--accent);text-decoration:underline}
.eyebrow{display:inline-flex;align-items:center;gap:10px;margin:28px 0 0;padding:6px 14px 6px 8px;border-radius:999px;background:rgba(255,255,255,.04);border:1px solid var(--line-strong);color:var(--ink-soft);font-size:13.5px;font-weight:500}
.eyebrow::before{content:"";width:20px;height:20px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#ffd1df,var(--accent) 60%,#b8336a);box-shadow:0 0 16px rgba(255,107,154,.5)}
.crumbs+main .eyebrow,.crumbs+main h1{margin-top:18px}
h1{font:600 clamp(2.6rem,6.8vw,4.6rem)/.98 var(--display);letter-spacing:-.055em;margin:.25em 0 .35em;text-wrap:balance;color:var(--ink)}
h2{font:600 clamp(1.75rem,4vw,2.45rem)/1.05 var(--display);letter-spacing:-.045em;color:var(--ink)}
h3{font-family:var(--display);letter-spacing:-.02em;font-weight:600}
.lead{font-size:1.2rem;line-height:1.6;color:var(--muted);max-width:60ch;text-wrap:pretty}
.updated{display:inline-flex;align-items:center;gap:8px;font-size:.84rem;color:var(--muted);background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:999px;padding:5px 12px;margin:4px 0 6px}
.updated a{color:var(--ink);text-decoration:underline;text-decoration-color:rgba(255,255,255,.3)}
.how-made{margin:28px 0 0;padding:16px 18px;border:1px solid var(--line);border-radius:18px;background:rgba(255,255,255,.03);font-size:.95rem}
p,li{text-wrap:pretty}
p,li,dd{color:var(--ink-soft)}
a{text-underline-offset:3px}
strong{color:var(--ink)}
.panel{background:linear-gradient(180deg,rgba(255,255,255,.05),rgba(255,255,255,.02));border:1px solid var(--line);border-radius:28px;padding:28px;box-shadow:0 30px 60px -40px rgba(0,0,0,.9);margin:32px 0}
@media (max-width:560px){.panel{padding:20px 16px;border-radius:22px}.wrap{padding:0 18px}}
table{border-collapse:separate;border-spacing:0}
.table-scroll{border:1px solid var(--line);border-radius:var(--r-md);background:rgba(255,255,255,.03);overflow-x:auto}
.panel .table-scroll{border:0;background:transparent}
th,td{padding:12px 12px;border-bottom:1px solid var(--line)}
thead th{color:var(--muted)}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:rgba(255,255,255,.03)}
.mm-cell,.spec,svg .mm{color:var(--accent);fill:var(--accent)}
.map-card,.facts div,.related a,.posts li,.features li{background:rgba(255,255,255,.035);border-color:var(--line);border-radius:22px;transition:border-color .3s var(--ease),background-color .3s var(--ease),transform .3s var(--ease)}
.related a:hover,.posts li:hover,.features li:hover,.map-card:hover{border-color:rgba(255,107,154,.4);background:rgba(255,107,154,.05)}
.note{background:var(--accent-soft);color:var(--ink-soft);border:1px solid rgba(255,107,154,.2)}
code,kbd{background:rgba(255,255,255,.06);border-radius:6px;padding:1px 6px}
.btn{display:inline-flex;align-items:center;justify-content:center;min-height:48px;padding:12px 24px;border-radius:999px;background:var(--accent);color:var(--accent-ink);font-weight:650;text-decoration:none;box-shadow:0 14px 34px -14px var(--accent),inset 0 1px 0 rgba(255,255,255,.4)}
.btn:hover{background:var(--accent);filter:brightness(1.06)}
.cta{position:relative;overflow:hidden;text-align:center;color:var(--ink);background:radial-gradient(600px 260px at 85% 0%,rgba(255,107,154,.35),transparent 70%),radial-gradient(500px 240px at 0% 100%,rgba(150,110,255,.18),transparent 70%),#141218;border:1px solid var(--line-strong);border-radius:32px;padding:52px 26px;margin:56px 0;box-shadow:var(--shadow-lg)}
.cta h2{color:#fff;font-size:clamp(2rem,5vw,2.9rem)}
.cta p{color:var(--muted)}
.cta .btn{background:var(--accent);color:var(--accent-ink);min-height:54px;padding:14px 28px;font-size:1rem}
.cta .btn:hover{background:var(--accent)}
.faq dl{margin:0}
.faq dt{font-size:1.05rem;font-weight:600;color:var(--ink);margin-top:0;padding-top:18px;border-top:1px solid var(--line)}
.faq dd{padding-bottom:18px;margin:6px 0 0;color:var(--muted)}
.faq dl dd:last-of-type{border-bottom:1px solid var(--line)}
.panel .faq dt:first-child,dl.faq dt:first-child{border-top:0;padding-top:4px}
html.motion-ready main{opacity:0;animation:motion-fallback 0s 2.5s forwards}@keyframes motion-fallback{to{opacity:1}}\nhtml.lenis,html.lenis body{height:auto}.lenis.lenis-smooth{scroll-behavior:auto!important}.lenis.lenis-stopped{overflow:clip}

/* Note about the page, just above the footer */
.page-note{max-width:900px;margin:56px auto 0;padding:0 24px;color:var(--muted);font-size:.92rem}
/* Smooth on phones: no live blur behind the sticky header on touch screens */
@media (hover:none),(max-width:960px){.site-head-in{background:rgba(14,12,17,.94);-webkit-backdrop-filter:none;backdrop-filter:none}.menu-panel{background:#141218;-webkit-backdrop-filter:none;backdrop-filter:none}}
/* Footer (shared with the try-on) */
${FOOTER_CSS}`;
