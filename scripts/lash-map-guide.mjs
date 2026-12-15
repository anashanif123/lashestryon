// Builds public/lash-map-guide/index.html, a plain HTML page (no JavaScript needed to read it),
// from the same lash styles the try-on uses, so the maps on the guide always match the app.
// Run it after changing a style in src/lib/lashStyles.js:  npm run guide
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES, specText } from "../src/lib/lashStyles.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "public", "lash-map-guide", "index.html");
const URL = "https://lashtryon.com/lash-map-guide/";
const GA_ID = "G-R2H11EXNB8"; // same GA4 stream as the try-on
const UPDATED = "2026-12-14";

const style = (id) => {
  const s = LASH_STYLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown style ${id}`);
  return s;
};
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const mmList = (map) => map.map((m) => +m.toFixed(1)).join("-");

// A small drawing of a lash map: the lid line and one lash at each of the 5 mapping points,
// drawn to scale with its length in mm. Positions along the lid match the app's own anchors.
function mapSvg(map, curl, label) {
  const W = 320;
  const H = 150;
  const x0 = 24;
  const x1 = 296;
  const anchors = [0.15, 0.33, 0.5, 0.69, 1];
  const lidY = (t) => 128 - Math.sin(Math.PI * t) * 26; // gentle upper-lid arc
  const scale = 6.2; // px per mm
  const lashes = map
    .map((mm, i) => {
      const t = anchors[i];
      const x = x0 + (x1 - x0) * t;
      const y = lidY(t);
      const lean = (t - 0.5) * 0.5; // lashes fan out from the centre of the eye
      const tx = x + Math.sin(lean) * mm * scale;
      const ty = y - Math.cos(lean) * mm * scale;
      return `<line x1="${x.toFixed(1)}" y1="${y.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" class="lash"/><text x="${tx.toFixed(1)}" y="${(ty - 6).toFixed(1)}" class="mm">${+mm.toFixed(1)}</text>`;
    })
    .join("");
  let lid = "";
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    lid += `${i ? "L" : "M"}${(x0 + (x1 - x0) * t).toFixed(1)} ${lidY(t).toFixed(1)}`;
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}: ${mmList(map)} mm, ${curl} curl, inner corner to outer corner"><path d="${lid}" class="lid"/>${lashes}<text x="${x0}" y="146" class="end">inner</text><text x="${x1}" y="146" class="end" text-anchor="end">outer</text></svg>`;
}

// Eye shapes. Picks follow the same rules the try-on uses when it reads your eye shape
// (src/lib/eyeShape.js), plus the curl guidance in CURLS. Starting points, not rules.
const SHAPES = [
  {
    id: "almond",
    name: "Almond eyes",
    look: "Slightly longer than they are tall, with the outer corner level or a touch higher than the inner corner.",
    why: "Almond eyes suit almost every map, so you can choose by mood. A cat eye stretches the shape a little further for a lifted look, and a natural map keeps it soft.",
    picks: ["cat-eye", "natural"],
    curl: "C or CC",
    avoid: "Nothing in particular. Very long outer corners can look heavy if your natural lashes are short.",
  },
  {
    id: "round",
    name: "Round eyes",
    look: "You can see white above or below the iris, and the eye looks about as tall as it is wide.",
    why: "Length at the outer corner draws the eye outwards, so it looks longer and less round. A cat eye or squirrel map does this; a wispy set adds the same pull with texture.",
    picks: ["cat-eye", "squirrel"],
    curl: "C",
    avoid: "A doll eye map, which is longest at the centre and makes round eyes look rounder still.",
  },
  {
    id: "hooded",
    name: "Hooded eyes",
    look: "A fold of skin from the brow bone sits over the crease, so little or none of the lid shows when your eyes are open.",
    why: "The fold presses lashes down and hides them. A curl with a flat base and a sharp lift, L or M, carries the lash out from under the fold, and keeping the longest lashes near the centre stops the fold from pushing long outer lashes down.",
    picks: ["open-eye", "doll-eye"],
    curl: "L or M",
    curlNote: true,
    avoid: "Long outer corners and a soft J or B curl, which disappear under the fold.",
  },
  {
    id: "downturned",
    name: "Downturned eyes",
    look: "The outer corner sits lower than the inner corner.",
    why: "Lift the middle of the eye and keep the outer corner short, so the lashes don't pull the eye further down. A doll eye or open eye map lifts the centre; a squirrel map lifts where the iris ends without dragging the corner.",
    picks: ["doll-eye", "squirrel"],
    curl: "CC or D",
    avoid: "Cat eye and fox eye maps, whose long outer corners exaggerate the downward slope.",
  },
  {
    id: "upturned",
    name: "Upturned eyes",
    look: "The outer corner sits higher than the inner corner.",
    why: "The eye already has a natural lift, so balance it with length at the centre. A doll eye map opens the eye, and a hybrid set adds fullness evenly across the lid.",
    picks: ["doll-eye", "hybrid"],
    curl: "C or CC",
    avoid: "Very long, swept outer corners, which can make the tilt look sharp.",
  },
  {
    id: "monolid",
    name: "Monolid eyes",
    look: "There is no visible crease between the lid and the brow bone.",
    why: "Lashes often grow straight or slightly down, so the curl matters more than the length. An L or M curl lifts them up and away from the lid; a natural or open eye map then keeps the look in proportion.",
    picks: ["natural", "open-eye"],
    curl: "L or M",
    curlNote: true,
    avoid: "Soft J curls, which tend to vanish against the lid.",
  },
];

const FAQS = [
  {
    q: "What is a lash map?",
    a: "A lash map is the plan your lash artist follows. It gives the extension length in millimetres at points along your eye, usually the inner corner, the start of the iris, the pupil, the end of the iris and the outer corner, plus the curl and thickness.",
  },
  {
    q: "How do I read a lash map like 8-9-10-12-13?",
    a: "Read it from the inner corner to the outer corner. 8-9-10-12-13 means 8 mm at the inner corner, 9 mm where the iris starts, 10 mm at the pupil, 12 mm where the iris ends and 13 mm at the outer corner. That one is a cat eye.",
  },
  {
    q: "Which lash map is best for hooded eyes?",
    a: "Usually an open eye or doll eye map, with the longest lashes near the centre, in an L or M curl. The flat base and sharp lift of those curls bring the lashes out from under the fold.",
  },
  {
    q: "Which lash map suits downturned eyes?",
    a: "A map that lifts the middle and stays short at the outer corner, such as doll eye or open eye. Long outer corners, as in a cat eye, can make downturned eyes look more downturned.",
  },
  {
    q: "Can my lash artist use these maps as they are?",
    a: "Use them as a starting point. Your artist will adjust lengths to your own natural lashes, because extensions that are too long or heavy for them can damage them.",
  },
];

function shapeSection(sh) {
  const cards = sh.picks
    .map((id) => {
      const s = style(id);
      return `<figure class="map-card">${mapSvg(s.map, s.curl, `${s.name} lash map`)}<figcaption><strong>${esc(s.name)}</strong><span class="spec">${esc(specText(s))}</span><span class="blurb">${esc(s.blurb)}</span></figcaption></figure>`;
    })
    .join("");
  const curlNote = sh.curlNote
    ? `<p class="note">The maps above show the try-on's default curl. Ask for the same lengths in an ${esc(sh.curl)} curl, which has a flat base and then a sharp lift. You can switch the curl in the try-on too.</p>`
    : "";
  return `<section class="shape" id="${sh.id}" aria-labelledby="${sh.id}-h">
  <h2 id="${sh.id}-h">Lash map for ${esc(sh.name.toLowerCase())}</h2>
  <p class="look"><strong>How to tell:</strong> ${esc(sh.look)}</p>
  <p>${esc(sh.why)}</p>
  <div class="maps">${cards}</div>
  ${curlNote}
  <dl class="facts"><div><dt>Curl</dt><dd>${esc(sh.curl)}</dd></div><div><dt>Go easy on</dt><dd>${esc(sh.avoid)}</dd></div></dl>
</section>`;
}

const tableRows = SHAPES.map((sh) => {
  const s = style(sh.picks[0]);
  return `<tr><th scope="row"><a href="#${sh.id}">${esc(sh.name.replace(" eyes", ""))}</a></th><td>${esc(s.name)}<span class="mm-cell">${mmList(s.map)} mm</span></td><td>${esc(sh.curl)}</td></tr>`;
}).join("");

const title = "Lash Maps by Eye Shape: Almond, Round, Hooded, Downturned";
const description =
  "Lash maps in mm for almond, round, hooded, downturned, upturned and monolid eyes, with the curl to ask for. Try each map on your own selfie, free.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${URL}#article`,
      headline: "Lash maps by eye shape",
      description,
      url: URL,
      mainEntityOfPage: URL,
      inLanguage: "en",
      datePublished: UPDATED,
      dateModified: UPDATED,
      image: "https://lashtryon.com/og-image.png",
      author: { "@type": "Organization", name: "Lash Try-On", url: "https://lashtryon.com/" },
      publisher: { "@type": "Organization", name: "Lash Try-On", url: "https://lashtryon.com/" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Lash Try-On", item: "https://lashtryon.com/" },
        { "@type": "ListItem", position: 2, name: "Lash maps by eye shape", item: URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${URL}" />
<meta name="theme-color" content="#faf6f2" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Lash Try-On" />
<meta property="og:url" content="${URL}" />
<meta property="og:title" content="Lash maps by eye shape, in mm" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="https://lashtryon.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Lash maps by eye shape, in mm" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="https://lashtryon.com/og-image.png" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GA_ID}",{anonymize_ip:true});</script>
<style>
:root{--bg:#faf6f2;--panel:#fffdfb;--ink:#1f1418;--ink-soft:#3d2d33;--muted:#6f5d64;--line:#eadfd8;--accent:#8c3b5e;--accent-soft:#f4e6ec;--gold:#b08a5a;--display:"Cormorant Garamond",Georgia,serif;--body:"Manrope","Helvetica Neue",Arial,sans-serif}
*{box-sizing:border-box}
html{-webkit-text-size-adjust:100%;scroll-behavior:smooth}
@media (prefers-reduced-motion:reduce){html{scroll-behavior:auto}}
body{margin:0;background:radial-gradient(1200px 600px at 85% -10%,rgba(176,138,90,.1),transparent 60%),var(--bg);color:var(--ink);font:400 16.5px/1.65 var(--body)}
a{color:var(--accent)}
a:focus-visible,.btn:focus-visible{outline:2px solid var(--accent);outline-offset:3px;border-radius:6px}
.wrap{max-width:880px;margin:0 auto;padding:0 20px}
header.top{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:18px 0}
.brand{font:600 1.35rem/1 var(--display);color:var(--ink);text-decoration:none}
.btn{display:inline-block;background:var(--accent);color:#fff;text-decoration:none;font-weight:600;padding:11px 18px;border-radius:999px;transition:transform .2s,background .2s;white-space:nowrap}
.btn:hover{background:#7a3251}.btn:active{transform:translateY(1px)}
.btn-sm{padding:8px 14px;font-size:.9rem}
.crumbs{font-size:.85rem;color:var(--muted);margin:8px 0 0}
.crumbs a{color:var(--muted)}
h1{font:600 clamp(2.1rem,6vw,3.2rem)/1.08 var(--display);letter-spacing:-.01em;margin:.35em 0 .3em;text-wrap:balance}
h2{font:600 clamp(1.6rem,4.4vw,2.1rem)/1.15 var(--display);margin:0 0 .4em;text-wrap:balance}
h3{font-size:1.05rem;margin:0 0 .3em}
.lead{font-size:1.1rem;color:var(--ink-soft);max-width:62ch}
p{max-width:68ch}
.updated{font-size:.85rem;color:var(--muted)}
.panel{background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:22px;margin:28px 0}
.how-read{display:grid;gap:18px;align-items:center}
@media (min-width:720px){.how-read{grid-template-columns:1fr 1.1fr}}
.how-read svg{width:100%;height:auto}
table{width:100%;border-collapse:collapse;font-size:.95rem}
th,td{text-align:left;padding:10px 8px;border-bottom:1px solid var(--line);vertical-align:top}
thead th{font-size:.78rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.mm-cell{display:block;font-variant-numeric:tabular-nums;white-space:nowrap;color:var(--accent);font-weight:600;font-size:.9rem}
@media (max-width:480px){.panel{padding:18px 14px}th,td{padding:10px 6px}}
.table-scroll{overflow-x:auto}
.shape{padding:34px 0 10px;border-top:1px solid var(--line)}
.look{color:var(--ink-soft)}
.maps{display:grid;gap:16px;margin:18px 0}
@media (min-width:640px){.maps{grid-template-columns:1fr 1fr}}
.map-card{margin:0;background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:14px 14px 16px}
.map-card svg{display:block;width:100%;height:auto}
.map-card figcaption{display:grid;gap:2px;margin-top:6px}
.spec{font-variant-numeric:tabular-nums;font-size:.9rem;color:var(--accent);font-weight:600}
.blurb{font-size:.9rem;color:var(--muted)}
svg .lid{fill:none;stroke:var(--ink-soft);stroke-width:2.2;stroke-linecap:round}
svg .lash{stroke:var(--ink);stroke-width:2.4;stroke-linecap:round}
svg .mm{font:700 12px var(--body);fill:var(--accent);text-anchor:middle}
svg .end{font:500 10.5px var(--body);fill:var(--muted)}
.note{font-size:.93rem;color:var(--ink-soft);background:var(--accent-soft);border-radius:12px;padding:10px 14px}
.facts{display:grid;gap:10px;margin:14px 0 0}
@media (min-width:640px){.facts{grid-template-columns:1fr 2fr}}
.facts div{background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:10px 14px}
.facts dt{font-size:.75rem;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)}
.facts dd{margin:2px 0 0}
.cta{text-align:center;background:var(--ink);color:#fff;border-radius:24px;padding:34px 22px;margin:40px 0}
.cta h2{color:#fff}.cta p{margin:0 auto 18px;color:#e9dde2}
.cta .btn{background:#fff;color:var(--ink)}.cta .btn:hover{background:var(--accent-soft)}
.faq dt{font-weight:700;margin-top:16px}.faq dd{margin:4px 0 0;color:var(--ink-soft);max-width:68ch}
footer{padding:26px 0 40px;color:var(--muted);font-size:.88rem;border-top:1px solid var(--line);margin-top:30px}
</style>
</head>
<body>
<div class="wrap">
<header class="top"><a class="brand" href="/">Lash Try-On</a><a class="btn btn-sm" href="/">Try on your selfie</a></header>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / Lash maps by eye shape</nav>
<main>
<article>
<h1>Lash maps by eye shape</h1>
<p class="lead">The right lash map depends on the shape of your eyes. Below are starting maps in millimetres for almond, round, hooded, downturned, upturned and monolid eyes, with the curl to ask for and what to go easy on.</p>
<p class="updated">Updated ${new Date(UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>

<section class="panel" aria-labelledby="quick-h">
<h2 id="quick-h">Quick picks</h2>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Eye shape</th><th scope="col">Starting map</th><th scope="col">Curl</th></tr></thead>
<tbody>${tableRows}</tbody>
</table></div>
</section>

<section class="panel" aria-labelledby="read-h">
<h2 id="read-h">How to read a lash map</h2>
<div class="how-read">
<div>
<p>A lash map lists five lengths, from the inner corner to the outer corner: the inner corner, where the iris starts, the pupil, where the iris ends, and the outer corner.</p>
<p>So <strong>8-9-10-12-13</strong> is 8 mm at the inner corner rising to 13 mm at the outer corner. Where the longest number sits decides the look: near the outside for a cat eye, in the middle for a doll eye.</p>
</div>
${mapSvg(style("cat-eye").map, style("cat-eye").curl, "Example: cat eye lash map")}
</div>
</section>

${SHAPES.map(shapeSection).join("\n")}

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">See these maps on your own eyes</h2>
<p>Upload a selfie and try every map in this guide on your own eyes. It's free, and your photo never leaves your phone.</p>
<a class="btn" href="/">Try lashes on your selfie</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Lash map questions</h2>
<dl>
${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>
</article>
</main>
<footer>These maps are starting points to discuss with your lash artist, who will fit them to your natural lashes. <a href="/">Lash Try-On</a> · <a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume lashes</a> · <a href="/lash-try-on-for-salons/">For lash salons</a> · <a href="/blog/">Blog</a> · <a href="/about/">About</a></footer>
</div>
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${html.length} bytes)`);
