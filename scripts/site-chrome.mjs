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

const navLinks = (active) =>
  NAV.map(([key, href, label]) => `<a href="${href}"${key === active ? ' aria-current="page"' : ""}>${label}</a>`).join("");

export function siteHeader(active = "") {
  return `<a class="skip-link" href="#content">Skip to content</a>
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

export function siteFooter(note = "") {
  const year = 2026;
  return `<footer class="site-foot">
<div class="site-foot-in">
${note ? `<p class="foot-note">${note}</p>` : ""}
<div class="foot-grid">
<div class="foot-brand"><a class="site-brand" href="/"><span class="brand-mark">${BRAND_MARK}</span><span class="brand-text"><span class="brand-name">Lash Try-On</span><span class="brand-sub">Virtual lash try-on</span></span></a>
<p>Try lash extension styles on your own selfie, with real lash maps in mm. Free, and your photo never leaves your device.</p>
<a class="foot-btn" href="/">Try lashes on your selfie</a></div>
<div><h2>Guides</h2><ul><li><a href="/lash-map-guide/">Lash maps by eye shape</a></li><li><a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume</a></li><li><a href="/blog/how-to-try-on-lash-extensions-online/">How to try on lashes online</a></li><li><a href="/blog/eyelash-extension-simulator/">Eyelash simulator guide</a></li></ul></div>
<div><h2>For salons</h2><ul><li><a href="/lash-try-on-for-salons/">Lash try-on for salons</a></li><li><a href="/?s=example">See a sample salon</a></li><li><a href="/#contact">Get it for your salon</a></li></ul></div>
<div><h2>Lash Try-On</h2><ul><li><a href="/about/">About</a></li><li><a href="/blog/">Blog</a></li><li><a href="/#contact">Contact</a></li></ul></div>
</div>
<p class="foot-base"><span>© ${year} Lash Try-On</span><span>Your photo is processed on your device and never uploaded.</span></p>
</div>
</footer>`;
}

export const SITE_CSS = `
:root{--display:"Bricolage Grotesque","Geist",system-ui,sans-serif;--body:"Geist","Helvetica Neue",Arial,sans-serif;--bg:#f8f5f3;--panel:#fff;--ink:#17111a;--ink-soft:#3b3240;--muted:#6f6671;--line:#ebe3e5;--accent:#a8325e;--accent-soft:#f8e7ee;--gold:#c98aa0;--bg-deep:#f1ebe8;--line-strong:#dccbc2;--r-lg:24px;--r-md:16px;--shadow-sm:0 1px 2px rgba(58,26,40,.05),0 2px 8px rgba(58,26,40,.04);--shadow-md:0 2px 6px rgba(58,26,40,.05),0 12px 32px rgba(58,26,40,.08);--shadow-lg:0 24px 60px rgba(58,26,40,.16);--ease:cubic-bezier(.22,1,.36,1)}
body{background:radial-gradient(900px 520px at 88% -8%,rgba(232,150,182,.22),transparent 62%),radial-gradient(760px 480px at -8% 6%,rgba(255,196,170,.20),transparent 60%),var(--bg);background-attachment:fixed;-webkit-font-smoothing:antialiased;font-size:16.5px}
body::before{content:"";position:fixed;inset:0;pointer-events:none;z-index:0;opacity:.35;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0.3 0 0 0 0 0.2 0 0 0 0 0.22 0 0 0 0.05 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}
body>*{position:relative;z-index:1}
::selection{background:var(--accent-soft);color:var(--ink)}
.skip-link{position:absolute;left:12px;top:-60px;z-index:30;background:var(--ink);color:#fff;padding:8px 14px;border-radius:999px;font-weight:600;text-decoration:none}
.skip-link:focus{top:12px}

/* Header */
.site-head{position:sticky;top:0;z-index:20;background:rgba(248,245,243,.78);-webkit-backdrop-filter:saturate(1.4) blur(14px);backdrop-filter:saturate(1.4) blur(14px);border-bottom:1px solid rgba(234,223,216,.8)}
.site-head-in{max-width:1180px;margin:0 auto;padding:12px 24px;display:flex;align-items:center;gap:20px}
.site-brand{display:flex;align-items:center;gap:12px;text-decoration:none;color:var(--ink);min-width:0}
.brand-mark{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;color:var(--accent);background:var(--panel);border:1px solid var(--line);box-shadow:var(--shadow-sm)}
.brand-text{display:grid;line-height:1}
.brand-name{font-family:var(--display);font-size:22px;font-weight:700;letter-spacing:-.035em;white-space:nowrap}
.brand-sub{margin-top:4px;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);font-weight:600;white-space:nowrap}
.site-nav{display:flex;gap:2px;margin-left:auto}
.site-nav a,.menu-panel a{color:var(--ink-soft);text-decoration:none;font-weight:600;font-size:14.5px;padding:9px 13px;border-radius:999px;transition:background-color .2s var(--ease),color .2s var(--ease)}
.site-nav a:hover,.menu-panel a:hover{background:var(--panel);color:var(--accent)}
.site-nav a[aria-current],.menu-panel a[aria-current]{color:var(--accent);background:var(--accent-soft)}
.head-cta{display:inline-flex;align-items:center;justify-content:center;min-height:42px;padding:9px 18px;border-radius:999px;background:var(--ink);color:#fff;font-weight:700;font-size:14.5px;text-decoration:none;white-space:nowrap;box-shadow:0 10px 24px -12px rgba(23,17,26,.6);transition:filter .2s var(--ease),transform .15s var(--ease)}
.head-cta:hover{filter:brightness(.92)}.head-cta:active{transform:translateY(1px) scale(.985)}
.menu{display:none;margin-left:auto}
.menu summary{list-style:none;cursor:pointer;width:44px;height:44px;border-radius:14px;border:1px solid var(--line-strong);background:var(--panel);display:grid;align-content:center;justify-items:center;gap:4px}
.menu summary::-webkit-details-marker{display:none}
.menu summary span{display:block;width:18px;height:2px;border-radius:2px;background:var(--ink);transition:transform .25s var(--ease),opacity .2s}
.menu[open] summary span:nth-child(1){transform:translateY(6px) rotate(45deg)}.menu[open] summary span:nth-child(2){opacity:0}.menu[open] summary span:nth-child(3){transform:translateY(-6px) rotate(-45deg)}
.menu-panel{position:absolute;left:12px;right:12px;top:calc(100% + 8px);display:grid;gap:2px;padding:10px;background:var(--panel);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow-lg)}
.menu-panel a{padding:13px 14px;font-size:16px}
.menu-panel .menu-cta{margin-top:6px;color:#fff;justify-content:center}
.menu-panel .menu-cta:hover{color:#fff;background:var(--ink)}
@media (max-width:1020px){.site-nav{display:none}.head-cta{margin-left:auto}}
@media (max-width:1020px){.menu{display:block;margin-left:0}}
@media (max-width:560px){.site-head-in{padding:10px 16px;gap:10px}.head-cta{display:none}.menu{margin-left:auto}.brand-mark{width:40px;height:40px;border-radius:12px}.brand-name{font-size:23px}.brand-sub{font-size:9.5px}.menu-panel .menu-cta{display:flex}}
@media (min-width:561px){.menu-panel .menu-cta{display:none}}

/* Page */
.wrap{max-width:900px;padding:0 24px}
main{padding:10px 0 20px}
.crumbs{font-size:.84rem;margin:26px 0 0;letter-spacing:.01em}
.crumbs a{text-decoration:none}.crumbs a:hover{color:var(--accent);text-decoration:underline}
.eyebrow{display:inline-flex;align-items:center;gap:8px;margin:28px 0 0;padding:6px 12px 6px 10px;border-radius:999px;background:rgba(255,255,255,.8);border:1px solid var(--line);box-shadow:var(--shadow-sm);color:var(--ink-soft);font-size:13.5px;font-weight:600}
.eyebrow::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--accent);box-shadow:0 0 0 4px var(--accent-soft)}
.crumbs+main .eyebrow,.crumbs+main h1{margin-top:18px}
h1{font:700 clamp(2.5rem,6.6vw,4.4rem)/.96 var(--display);letter-spacing:-.05em;margin:.25em 0 .35em;text-wrap:balance}
article>h2,main>h2,section>h2{font-weight:700;letter-spacing:-.04em}
h2{font:700 clamp(1.7rem,4vw,2.35rem)/1.05 var(--display);letter-spacing:-.04em}
h3{font-family:var(--display);letter-spacing:-.02em}
.lead{font-size:1.15rem;line-height:1.65;color:var(--ink-soft);max-width:60ch;text-wrap:pretty}
.updated{display:inline-flex;align-items:center;gap:8px;font-size:.84rem;color:var(--muted);background:var(--panel);border:1px solid var(--line);border-radius:999px;padding:5px 12px;margin:4px 0 6px}
p,li{text-wrap:pretty}
a{text-underline-offset:3px}
.panel{background:rgba(255,255,255,.78);border:1px solid var(--line);border-radius:28px;padding:28px;box-shadow:0 1px 0 rgba(255,255,255,.9) inset,0 20px 50px -30px rgba(122,36,72,.25);margin:32px 0}
@media (max-width:560px){.panel{padding:20px 16px;border-radius:20px}.wrap{padding:0 18px}}
table{border-collapse:separate;border-spacing:0}
.table-scroll{border:1px solid var(--line);border-radius:var(--r-md);background:var(--panel);overflow-x:auto}
.panel .table-scroll{border:0;background:transparent}
th,td{padding:12px 12px}
tbody tr:last-child td{border-bottom:0}
tbody tr:hover td{background:rgba(244,230,236,.35)}
.btn{min-height:46px;padding:12px 22px;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 1px 0 rgba(255,255,255,.18) inset,0 8px 20px -8px var(--accent)}
.cta{position:relative;overflow:hidden;background:radial-gradient(600px 260px at 90% 0%,rgba(232,120,166,.55),transparent 70%),radial-gradient(500px 240px at 0% 100%,rgba(255,170,140,.30),transparent 70%),var(--ink);border-radius:32px;padding:46px 26px;margin:48px 0;box-shadow:var(--shadow-lg)}
.cta h2{font-size:clamp(2rem,5vw,2.7rem)}
.cta .btn{box-shadow:none;min-height:50px;padding:13px 26px;font-size:1rem}
.faq dl{margin:0}
.faq dt{font-size:1.02rem;margin-top:0;padding-top:18px;border-top:1px solid var(--line)}
.faq dd{padding-bottom:18px;margin:6px 0 0}
.faq dl dd:last-of-type{border-bottom:1px solid var(--line)}
.panel .faq dt:first-child,dl.faq dt:first-child{border-top:0;padding-top:4px}

/* Footer */
footer.site-foot{margin:56px 0 0;padding:0;border:0;color:#e9dde2;font-size:.94rem;background:var(--ink);position:relative;z-index:1}
.site-foot-in{max-width:1180px;margin:0 auto;padding:48px 24px 28px}
.foot-note{margin:0 0 30px;padding:0 0 22px;border-bottom:1px solid rgba(255,255,255,.12);color:#cdbcc4;font-size:.92rem;max-width:none}
.foot-grid{display:grid;gap:34px;grid-template-columns:1.6fr 1fr 1fr 1fr}
@media (max-width:860px){.foot-grid{grid-template-columns:1fr 1fr}.foot-brand{grid-column:1/-1}}
.site-foot .site-brand{color:#fff}
.site-foot .brand-mark{background:rgba(255,255,255,.06);border-color:rgba(255,255,255,.14);color:#e8b9cc;box-shadow:none}
.site-foot .brand-sub{color:#b9a5ae}
.foot-brand p{color:#cdbcc4;margin:16px 0 18px;max-width:38ch}
.foot-btn{display:inline-flex;min-height:44px;align-items:center;padding:10px 20px;border-radius:999px;background:#fff;color:var(--ink);font-weight:700;text-decoration:none;font-size:.94rem}
.foot-btn:hover{background:var(--accent-soft)}
.site-foot h2{font:600 .82rem/1 var(--body);letter-spacing:0;color:#b9a5ae;margin:6px 0 14px}
.site-foot ul{list-style:none;margin:0;padding:0;display:grid;gap:10px}
.site-foot li a{color:#f4ecef;text-decoration:none}
.site-foot li a:hover{color:#fff;text-decoration:underline}
.foot-base{display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px 20px;margin:40px 0 0;padding-top:20px;border-top:1px solid rgba(255,255,255,.12);color:#b9a5ae;font-size:.85rem;max-width:none}
.lead{font-size:1.2rem}
.crumbs{color:var(--muted)}
.map-card,.facts div,.related a,.posts li,.features li{border-radius:22px}
.btn{background:linear-gradient(180deg,color-mix(in srgb,var(--accent) 88%,#fff),var(--accent))}
.cta .btn{background:#fff}
`;
