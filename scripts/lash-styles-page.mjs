// Builds public/lash-extension-styles/index.html: every lash extension style in the try-on, with
// its map drawn to scale, its spec and the eye shapes the lash map guide picks it for. Everything
// comes from src/lib/lashStyles.js and the guide's eye shape data. Run: npm run guide:styles
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES, CURLS, ZONES, specText } from "../src/lib/lashStyles.js";
import { SITE_CSS, RAMPIFY_TAG, siteHeader, siteFooter, AUTHOR, PUBLISHER, byline, howMade } from "./site-chrome.mjs";
import { style, esc, mmList, mapSvg, SHAPES, GUIDE_CSS } from "./lash-map-shared.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SLUG = "lash-extension-styles";
const URL = `https://lashtryon.com/${SLUG}/`;
const OUT = join(root, "public", SLUG, "index.html");
const GA_ID = "G-R2H11EXNB8";
const UPDATED = "2026-12-22";
const niceDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// Pages that go deeper on one style.
const DEEPER = {
  "cat-eye": ["/blog/cat-eye-lash-map/", "Cat eye lash map"],
  "doll-eye": ["/blog/doll-eye-lash-map/", "Doll eye lash map"],
  "open-eye": ["/blog/doll-eye-lash-map/#open", "Doll eye vs open eye"],
  squirrel: ["/blog/squirrel-lash-map/", "Squirrel lash map"],
  wispy: ["/blog/wispy-lash-map/", "Wispy lash map"],
  hybrid: ["/blog/hybrid-lash-map/", "Hybrid lash map"],
  volume: ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume"],
  "mega-volume": ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume"],
};
const EYE_PAGE = { hooded: "/lash-map-for-hooded-eyes/", almond: "/lash-map-for-almond-eyes/", round: "/lash-map-for-round-eyes/", downturned: "/lash-map-for-downturned-eyes/", monolid: "/lash-map-for-monolid-eyes/" };

const GROUPS = [
  {
    id: "shape",
    h: "Styles by where the length sits",
    p: "These styles are all classic lashes, one extension per natural lash. What changes is where the longest lashes go, which changes the shape of your eye.",
    ids: ["natural", "cat-eye", "doll-eye", "open-eye", "squirrel", "fox-eye"],
  },
  {
    id: "texture",
    h: "Styles by fullness and texture",
    p: "These styles use fans of fine lashes, alone or mixed with classic lashes, for more fullness, a darker lash line or spiky texture.",
    ids: ["hybrid", "wispy", "volume", "mega-volume", "wet-look", "anime"],
  },
  {
    id: "lift",
    h: "Not extensions: lash lift",
    p: "A lash lift curls and tints your own lashes instead of adding extensions.",
    ids: ["lash-lift"],
  },
];
// Every style appears exactly once.
const listed = GROUPS.flatMap((g) => g.ids);
if (listed.length !== LASH_STYLES.length || LASH_STYLES.some((s) => !listed.includes(s.id))) throw new Error("GROUPS must list every style in lashStyles.js once");

const pickedFor = (id) => SHAPES.filter((sh) => sh.picks.includes(id));
const peakText = (map) => {
  let at = 0;
  map.forEach((m, i) => {
    if (m >= map[at]) at = i;
  });
  return ZONES[at].label.toLowerCase();
};
const kind = (s) => (s.fan > 1 ? (s.fanEvery > 1 ? `Hybrid: classic lashes and ${s.fan}D fans` : `Volume: ${s.fan}D fans`) : s.id === "lash-lift" ? "Your own lashes" : "Classic: one extension per lash");

function card(s) {
  const shapes = pickedFor(s.id);
  const shapeLinks = shapes.map((sh) => (EYE_PAGE[sh.id] ? `<a href="${EYE_PAGE[sh.id]}">${esc(sh.name.toLowerCase())}</a>` : `<a href="/lash-map-guide/#${sh.id}">${esc(sh.name.toLowerCase())}</a>`));
  const deeper = DEEPER[s.id] ? ` · <a href="${DEEPER[s.id][0]}">${esc(DEEPER[s.id][1])}</a>` : "";
  return `<section class="style-card" id="${s.id}" aria-labelledby="${s.id}-h">
<h3 id="${s.id}-h">${esc(s.name)}</h3>
<p class="blurb-lg">${esc(s.blurb)}.</p>
${mapSvg(s.map, s.curl, `${s.name} lash map`)}
<dl class="facts"><div><dt>Map</dt><dd>${mmList(s.map)} mm, longest at the ${esc(peakText(s.map))}</dd></div><div><dt>Type</dt><dd>${esc(kind(s))}</dd></div><div><dt>Curl</dt><dd>${esc(s.curl)}: ${esc(CURLS[s.curl].note)}</dd></div>${shapes.length ? `<div><dt>Picked for</dt><dd>${shapeLinks.join(", ")}</dd></div>` : ""}</dl>
<p class="try"><a href="/?style=${s.id}">Try ${esc(s.name)} on your selfie</a>${deeper}</p>
</section>`;
}

const tableRows = LASH_STYLES.map((s) => `<tr><th scope="row"><a href="#${s.id}">${esc(s.name)}</a></th><td><span class="mm-cell">${mmList(s.map)} mm</span>${esc(s.curl)} curl</td><td>${esc(s.blurb)}</td></tr>`).join("");

const FAQS = [
  { q: "What are the main lash extension styles?", a: `By shape: natural, cat eye, doll eye, open eye, squirrel and fox eye, which differ in where the longest lashes sit. By fullness and texture: hybrid, wispy, volume, mega volume, wet look and anime. A lash lift is the option without extensions.` },
  { q: "What is the difference between a lash style and a lash type?", a: "The type is how many lashes go on each natural lash: classic is one, volume is a fan of several, hybrid mixes the two. The style is the shape the lengths make along your eye, such as cat eye or doll eye. Most styles can be done in any type." },
  { q: "Which lash extension style suits me?", a: "It depends mostly on your eye shape. Length at the outer corner, as in a cat eye, lengthens round eyes but drags downturned ones. Length at the centre, as in a doll eye, opens hooded eyes. The lash map guide gives starting maps for each eye shape." },
  { q: "What is the most natural lash extension style?", a: `A natural classic set, ${mmList(style("natural").map)} mm, builds gently to just past the iris. If you don't want extensions at all, a lash lift curls and tints your own lashes.` },
  { q: "Which lash extension style is the most dramatic?", a: `Mega volume, with dense 8D fans of 0.05 mm lashes, gives the darkest lash line. For drama in shape rather than fullness, fox eye has the longest outer corners, ${mmList(style("fox-eye").map)} mm.` },
  { q: "Can I try lash extension styles before booking?", a: "Yes. Lash Try-On draws all 13 styles on your own selfie, free and without an app. You can change each length, the curl and the fullness, then send the look to your lash artist." },
];

const title = "Lash Extension Styles: All 13 Looks With Maps in mm";
const description = "Every lash extension style explained: natural, cat eye, doll eye, fox eye, hybrid, wispy, volume and more, each with its map in mm. Try them on your selfie.";
if (description.length > 160) throw new Error(`description is ${description.length} characters`);

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Article", "@id": `${URL}#article`, headline: "Lash extension styles", description, url: URL, mainEntityOfPage: URL, inLanguage: "en", datePublished: UPDATED, dateModified: UPDATED, image: "https://lashtryon.com/og-image.png", author: AUTHOR, publisher: PUBLISHER },
    {
      "@type": "ItemList",
      name: "Lash extension styles",
      itemListElement: LASH_STYLES.map((s, i) => ({ "@type": "ListItem", position: i + 1, name: s.name, url: `${URL}#${s.id}` })),
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Lash Try-On", item: "https://lashtryon.com/" },
        { "@type": "ListItem", position: 2, name: "Lash extension styles", item: URL },
      ],
    },
    { "@type": "FAQPage", mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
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
<meta property="og:title" content="Lash extension styles, with maps in mm" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="https://lashtryon.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Lash extension styles, with maps in mm" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="https://lashtryon.com/og-image.png" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GA_ID}",{anonymize_ip:true});</script>
<style>
${GUIDE_CSS}
.styles-grid{display:grid;gap:16px;margin:18px 0}
@media (min-width:720px){.styles-grid{grid-template-columns:1fr 1fr}}
.style-card{background:var(--panel);border:1px solid var(--line);border-radius:16px;padding:16px}
.style-card svg{display:block;width:100%;height:auto;max-width:360px;margin:6px auto}
.style-card .facts{grid-template-columns:1fr}
.blurb-lg{color:var(--ink-soft);margin:0 0 4px}
.try{margin:12px 0 0;font-weight:600}
.group{padding:30px 0 6px;border-top:1px solid var(--line)}
</style>
<style>${SITE_CSS}</style>
${RAMPIFY_TAG}
</head>
<body>
${siteHeader("types")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / Lash extension styles</nav>
<main id="content">
<article>
<p class="eyebrow">Lash style guide</p>
<h1>Lash extension styles</h1>
<p class="lead">There are ${LASH_STYLES.length} lash extension styles in the try-on, from a soft natural set to mega volume. Each one below has its lash map drawn to scale in millimetres, the curl, and the eye shapes it suits best.</p>
${byline(`Updated ${niceDate(UPDATED)}`)}

<section class="panel" aria-labelledby="quick-h">
<h2 id="quick-h">All styles at a glance</h2>
<p>Read each map from the inner corner to the outer corner. Where the longest number sits decides the shape.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Style</th><th scope="col">Map</th><th scope="col">The look</th></tr></thead>
<tbody>${tableRows}</tbody>
</table></div>
</section>

${GROUPS.map((g) => `<section class="group" id="${g.id}" aria-labelledby="${g.id}-h">
<h2 id="${g.id}-h">${esc(g.h)}</h2>
<p>${esc(g.p)}</p>
<div class="styles-grid">${g.ids.map((id) => card(style(id))).join("")}</div>
</section>`).join("\n")}

<section class="panel" aria-labelledby="choose-h">
<h2 id="choose-h">How to choose a style</h2>
<p><strong>Start with your eye shape.</strong> Length at the outer corner draws the eye outwards, so it suits round and almond eyes and drags downturned ones. Length at the centre opens the eye, which helps hooded and downturned eyes. The <a href="/lash-map-guide/">lash map guide</a> has starting maps for each shape, and there are full pages for <a href="/lash-map-for-hooded-eyes/">hooded</a>, <a href="/lash-map-for-almond-eyes/">almond</a>, <a href="/lash-map-for-round-eyes/">round</a>, <a href="/lash-map-for-downturned-eyes/">downturned</a> and <a href="/lash-map-for-monolid-eyes/">monolid</a> eyes.</p>
<p><strong>Then choose the fullness.</strong> Classic looks like your own lashes, just longer. Hybrid and wispy add texture. Volume and mega volume give a darker, fuller line. <a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume</a> explains the difference.</p>
<p><strong>Then see it on your own eyes.</strong> A style can look very different on a model than on you.</p>
</section>

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">Try all ${LASH_STYLES.length} styles on your selfie</h2>
<p>Upload a selfie and switch between every style here, then adjust each length. It's free, and your photo never leaves your phone.</p>
<a class="btn" href="/">Try lash styles on your selfie</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about lash extension styles</h2>
<dl>
${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>
${howMade()}
</article>
</main>
</div>
${siteFooter("Every style here is a starting point. Your lash artist will fit the lengths to your natural lashes.")}
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${html.length} bytes)`);
