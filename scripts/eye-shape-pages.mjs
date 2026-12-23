// Builds one page per eye shape people search for most: public/lash-map-for-<shape>-eyes/index.html.
// Plain HTML in the lash map guide's look. Every map comes from src/lib/lashStyles.js and every
// curl from CURLS, so the pages always match what the try-on draws. Run: npm run guide:eyes
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES, CURLS, ZONES, specText } from "../src/lib/lashStyles.js";
import { SITE_CSS, RAMPIFY_TAG, siteHeader, siteFooter, AUTHOR, PUBLISHER, byline, howMade } from "./site-chrome.mjs";
import { style, esc, mmList, mapSvg, SHAPES, GUIDE_CSS } from "./lash-map-shared.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lashtryon.com";
const GA_ID = "G-R2H11EXNB8";
const niceDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const shape = (id) => {
  const s = SHAPES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown eye shape ${id}`);
  return s;
};

// Where a map is longest: the zone of its peak (the last one when two points tie, as a lash
// artist reads 7-9-10-11-11 as peaking at the outer corner).
const peakZone = (map) => {
  let at = 0;
  map.forEach((m, i) => {
    if (m >= map[at]) at = i;
  });
  return at;
};
// A map with the outer corner brought down, so the peak sits before the corner.
const softenOuter = (map) => {
  const out = [...map];
  out[4] = Math.min(out[4], out[3] - 1);
  return out;
};

// What each style does on a hooded lid, read from its own map: the fold pushes long outer
// lashes down, so styles that peak at the outer corner need it shortened.
function hoodedVerdict(s) {
  if (s.id === "lash-lift") return ["Works", "Lifts and curls your own lashes from the root, with no added length for the fold to push down."];
  const z = peakZone(s.map);
  if (z <= 2) return ["Good fit", `Longest at the ${ZONES[z].label.toLowerCase()}, so the lift shows under the fold.`];
  if (z === 3) return ["Good fit", "Peaks where the iris ends, then tapers before the corner."];
  const soft = softenOuter(s.map);
  return ["Shorten the corner", `Longest at the outer corner. Ask for ${mmList(soft)} mm instead.`];
}

// What each style does on almond eyes, read from where its map peaks.
function almondVerdict(s) {
  if (s.id === "lash-lift") return "Your own lashes, lifted: the most natural option.";
  const z = peakZone(s.map);
  if (z <= 2) return "Opens the eye at the centre, for a rounder, brighter look.";
  if (z === 3) return "Lifts where the iris ends without a long outer corner.";
  return "Stretches the almond shape outwards for a lifted look.";
}

const PAGES = [
  {
    slug: "lash-map-for-hooded-eyes",
    shape: "hooded",
    updated: "2026-12-22",
    title: "Lash Map for Hooded Eyes: Maps in mm and the Curl to Ask For",
    h1: "Lash map for hooded eyes",
    ogTitle: "Lash map for hooded eyes, in mm",
    description:
      "Lash maps in mm for hooded eyes: open eye, doll eye and a softer cat eye, with the L or M curl to ask for. See which of 13 styles suit hooded lids.",
    answer: () => {
      const o = style("open-eye");
      return `For hooded eyes, start with an <strong>open eye map: ${mmList(o.map)} mm</strong>, inner corner to outer corner, in an <strong>L or M curl</strong>. Keep the longest lashes near the centre and the outer corner short, so the fold of the lid doesn't press long outer lashes down and hide them.`;
    },
    lead: "A fold of skin over the crease hides lashes and pushes long outer corners down. These maps keep the length where it shows, and the curl lifts the lashes out from under the fold.",
    cards: () => {
      const cat = style("cat-eye");
      return [
        { s: style("open-eye"), note: "The safest start: lift at the pupil, short outer corner." },
        { s: style("doll-eye"), note: "More lift at the centre, for a wide-awake look." },
        {
          s: { ...cat, name: "Softer cat eye", map: softenOuter(cat.map), curl: "L" },
          spec: `${mmList(softenOuter(cat.map))} mm · L or M curl`,
          note: `A cat eye with the corner brought down from ${cat.map[4]} mm so the fold doesn't drag it. In the try-on, pick Cat Eye and shorten the outer corner.`,
        },
      ];
    },
    extra: () => {
      const curlRows = ["C", "CC", "D", "L", "M"]
        .map((id) => `<tr><th scope="row">${id}</th><td>${esc(CURLS[id].note)}.</td><td>${id === "L" || id === "M" ? "Best for hooded eyes" : id === "C" ? "Often hides under the fold" : "Can work if your lid is only partly hooded"}</td></tr>`)
        .join("");
      return `<section class="panel" aria-labelledby="curl-h">
<h2 id="curl-h">Which curl for hooded eyes?</h2>
<p>The curl matters as much as the length. A curl with a flat base and a sharp lift carries the lash out from under the fold before it turns up.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Curl</th><th scope="col">Shape</th><th scope="col">On hooded eyes</th></tr></thead>
<tbody>${curlRows}</tbody>
</table></div>
</section>
<section class="panel" aria-labelledby="partial-h">
<h2 id="partial-h">Partly hooded and hooded almond eyes</h2>
<p>If a little of your lid still shows when your eyes are open, you're partly hooded. The same maps work, and a CC or D curl may give enough lift. If your eyes are also almond shaped, you can keep a gentle lift at the outer third, as in the softer cat eye above, as long as the last point stays shorter than the one before it. See the <a href="/lash-map-for-almond-eyes/">lash map for almond eyes</a> for more almond maps.</p>
<p>Doing clusters at home? The same five lengths work as five segments, inner corner to outer corner.</p>
</section>`;
    },
    tableTitle: "Every style on hooded eyes",
    tableHead: ["Style", "Map", "On hooded eyes"],
    row: (s) => {
      const [v, why] = hoodedVerdict(s);
      return `<td><strong>${esc(v)}.</strong> ${esc(why)}</td>`;
    },
    cta: { h: "See these maps on your own hooded eyes", p: "Upload a selfie with your eyes open and try every map here on your own eyes, with the curl switched to L or M. It's free, and your photo never leaves your phone.", btn: "Try the open eye map", style: "open-eye" },
    faqs: () => {
      const o = style("open-eye");
      const d = style("doll-eye");
      return [
        { q: "What is the best lash map for hooded eyes?", a: `An open eye map, ${mmList(o.map)} mm from the inner corner to the outer corner, is a good start. A doll eye map, ${mmList(d.map)} mm, gives more lift at the centre. Both keep the longest lashes away from the outer corner, where the fold would push them down.` },
        { q: "Is C curl or L curl better for hooded eyes?", a: "Usually L or M. Their flat base carries the lash out from under the fold before it lifts, while a C curl starts curving straight away and often disappears under the lid. If your lid is only partly hooded, CC or D may be enough." },
        { q: "Can I get a cat eye with hooded eyes?", a: `Yes, with a softer corner. Keep the lift at the outer third but make the last point shorter than the one before it, for example ${mmList(softenOuter(style("cat-eye").map))} mm instead of ${mmList(style("cat-eye").map)} mm, so the fold doesn't drag the corner down.` },
        { q: "How long should lash extensions be for hooded eyes?", a: `Long enough to clear the fold when your eyes are open. The open eye and doll eye maps here are ${o.map[2]} and ${d.map[2]} mm at the pupil. Your lash artist will match the length to your own lashes, because extensions much longer than your natural lashes are too heavy for them.` },
        { q: "How can I see a lash map on my hooded eyes before booking?", a: "Upload a selfie to Lash Try-On with your eyes open, pick a style and adjust the lengths and curl. It draws the map on your own eye, scaled to your iris, so you can show your lash artist exactly what you want." },
      ];
    },
    note: "These maps are starting points for hooded eyes. Your lash artist will fit them to your natural lashes.",
  },
  {
    slug: "lash-map-for-almond-eyes",
    shape: "almond",
    updated: "2026-12-22",
    title: "Lash Map for Almond Eyes: Cat Eye, Natural and More, in mm",
    h1: "Lash map for almond eyes",
    ogTitle: "Lash map for almond eyes, in mm",
    description:
      "Lash maps in mm for almond eyes: cat eye, natural, squirrel and wispy, with the curl for each. See what all 13 styles do on almond eyes, then try them on.",
    answer: () => {
      const c = style("cat-eye");
      const n = style("natural");
      return `Almond eyes suit almost every lash map, so choose by the look you want. For a lifted look, start with a <strong>cat eye map: ${mmList(c.map)} mm</strong>, inner corner to outer corner, in a <strong>${c.curl} curl</strong>. For something softer, try a <strong>natural map: ${mmList(n.map)} mm</strong>.`;
    },
    lead: "Almond eyes are balanced, so the map decides the mood: length at the outer corner stretches the shape, length at the centre opens it up.",
    cards: () => [
      { s: style("cat-eye"), note: "Stretches the almond shape for a lifted look." },
      { s: style("natural"), note: "Soft and everyday, peaking just past the iris." },
      { s: style("squirrel"), note: "Lift where the iris ends, without a long corner." },
      { s: style("wispy"), note: "Texture from longer spikes over an even base." },
    ],
    extra: () => `<section class="panel" aria-labelledby="variant-h">
<h2 id="variant-h">Hooded almond, downturned almond</h2>
<p>Many almond eyes have a second trait that changes the map. <strong>Hooded almond eyes:</strong> keep the longest lashes nearer the centre and use an L or M curl, as in the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>. <strong>Downturned almond eyes:</strong> keep the outer corner shorter than the point before it, so a squirrel map works better than a cat eye. <strong>Upturned almond eyes:</strong> you already have lift, so a natural or doll eye map keeps it balanced.</p>
<p>Doing clusters at home? The same five lengths work as five segments, inner corner to outer corner.</p>
</section>`,
    tableTitle: "Every style on almond eyes",
    tableHead: ["Style", "Map", "On almond eyes"],
    row: (s) => `<td>${esc(almondVerdict(s))}</td>`,
    cta: { h: "See these maps on your own almond eyes", p: "Upload a selfie and try every map here on your own eyes, then fine-tune each length. It's free, and your photo never leaves your phone.", btn: "Try the cat eye map", style: "cat-eye" },
    faqs: () => {
      const c = style("cat-eye");
      const n = style("natural");
      const d = style("doll-eye");
      return [
        { q: "What is the best lash map for almond eyes?", a: `There isn't one best map, because almond eyes suit most of them. A cat eye, ${mmList(c.map)} mm, lifts and lengthens. A natural map, ${mmList(n.map)} mm, keeps it soft. Choose by the look you want.` },
        { q: "Do cat eye lashes suit almond eyes?", a: "Yes. A cat eye follows the natural lift of almond eyes and stretches the shape a little further. If your natural lashes are short, keep the outer corner moderate so it doesn't look heavy." },
        { q: "Should almond eyes get doll eye lashes?", a: `They can. A doll eye map, ${mmList(d.map)} mm, is longest at the pupil, so it makes almond eyes look rounder and more open. It's a different look rather than a wrong one.` },
        { q: "What curl suits almond eyes?", a: "C or CC. C is an even, natural curve and CC adds a little more lift. If your almond eyes are also hooded, an L or M curl lifts the lashes out from under the fold." },
        { q: "How can I see a lash map on my almond eyes before booking?", a: "Upload a selfie to Lash Try-On, pick a style and adjust the lengths. It draws the map on your own eye, scaled to your iris, so 10 mm looks like 10 mm, and you can send the look to your lash artist." },
      ];
    },
    note: "These maps are starting points for almond eyes. Your lash artist will fit them to your natural lashes.",
  },
];

function build(p) {
  const URL = `${SITE}/${p.slug}/`;
  const sh = shape(p.shape);
  const cards = p
    .cards()
    .map(({ s, note, spec }) => `<figure class="map-card">${mapSvg(s.map, s.curl, `${s.name} lash map`)}<figcaption><strong>${esc(s.name)}</strong><span class="spec">${esc(spec || specText(s))}</span><span class="blurb">${esc(note)}</span></figcaption></figure>`)
    .join("");
  const rows = LASH_STYLES.map((s) => `<tr><th scope="row"><a href="/?style=${s.id}">${esc(s.name)}</a></th><td><span class="mm-cell">${mmList(s.map)} mm</span>${esc(s.curl)} curl</td>${p.row(s)}</tr>`).join("");
  const faqs = p.faqs();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "Article", "@id": `${URL}#article`, headline: p.h1, description: p.description, url: URL, mainEntityOfPage: URL, inLanguage: "en", datePublished: p.updated, dateModified: p.updated, image: `${SITE}/og-image.png`, author: AUTHOR, publisher: PUBLISHER },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Lash Try-On", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Lash maps by eye shape", item: `${SITE}/lash-map-guide/` },
          { "@type": "ListItem", position: 3, name: p.h1, item: URL },
        ],
      },
      { "@type": "FAQPage", mainEntity: faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })) },
    ],
  };
  const others = PAGES.filter((x) => x !== p).map((x) => `<a href="/${x.slug}/">${esc(x.h1)}</a>`);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${URL}" />
<meta name="theme-color" content="#faf6f2" />
<meta property="og:type" content="article" />
<meta property="og:site_name" content="Lash Try-On" />
<meta property="og:url" content="${URL}" />
<meta property="og:title" content="${esc(p.ogTitle)}" />
<meta property="og:description" content="${esc(p.description)}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(p.ogTitle)}" />
<meta name="twitter:description" content="${esc(p.description)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
<link rel="icon" type="image/svg+xml" href="/favicon.svg" />
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GA_ID}",{anonymize_ip:true});</script>
<style>
${GUIDE_CSS}
.answer{font-size:1.08rem;background:var(--accent-soft);border-radius:16px;padding:16px 18px;margin:22px 0}
.maps.three{grid-template-columns:1fr}
@media (min-width:640px){.maps.three{grid-template-columns:1fr 1fr}}
.verdict-table td strong{color:var(--accent)}
.related{font-size:.95rem}
</style>
<style>${SITE_CSS}</style>
${RAMPIFY_TAG}
</head>
<body>
${siteHeader("maps")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / <a href="/lash-map-guide/">Lash maps by eye shape</a> / ${esc(p.h1)}</nav>
<main id="content">
<article>
<p class="eyebrow">Lash map guide</p>
<h1>${esc(p.h1)}</h1>
<p class="lead">${esc(p.lead)}</p>
${byline(`Updated ${niceDate(p.updated)}`)}
<p class="answer">${p.answer()}</p>

<section class="panel" aria-labelledby="tell-h">
<h2 id="tell-h">How to tell if you have ${esc(sh.name.toLowerCase())}</h2>
<p>${esc(sh.look)}</p>
<p>${esc(sh.why)}</p>
</section>

<section aria-labelledby="maps-h">
<h2 id="maps-h">Starting maps for ${esc(sh.name.toLowerCase())}</h2>
<p>Read each map from the inner corner to the outer corner: inner corner, iris start, pupil, iris end, outer corner.</p>
<div class="maps three">${cards}</div>
<dl class="facts"><div><dt>Curl</dt><dd>${esc(sh.curl)}</dd></div><div><dt>Go easy on</dt><dd>${esc(sh.avoid)}</dd></div></dl>
</section>

${p.extra()}

<section class="panel" aria-labelledby="all-h">
<h2 id="all-h">${esc(p.tableTitle)}</h2>
<p>All 13 styles in the try-on, with what each map does on ${esc(sh.name.toLowerCase())}. Tap a style to try it on your selfie.</p>
<div class="table-scroll"><table class="verdict-table">
<thead><tr>${p.tableHead.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead>
<tbody>${rows}</tbody>
</table></div>
</section>

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">${esc(p.cta.h)}</h2>
<p>${esc(p.cta.p)}</p>
<a class="btn" href="/?style=${p.cta.style}">${esc(p.cta.btn)}</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about lash maps for ${esc(sh.name.toLowerCase())}</h2>
<dl>
${faqs.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>
<p class="related">More maps: <a href="/lash-map-guide/">Lash maps for every eye shape</a> · ${others.join(" · ")} · <a href="/lash-extension-styles/">All lash extension styles</a> · <a href="/blog/cat-eye-lash-map/">Cat eye lash map</a> · <a href="/blog/wispy-lash-map/">Wispy lash map</a> · <a href="/blog/hybrid-lash-map/">Hybrid lash map</a></p>
${howMade()}
</article>
</main>
</div>
${siteFooter(esc(p.note))}
</body>
</html>
`;
}

for (const p of PAGES) {
  if (p.description.length > 160) throw new Error(`${p.slug}: description is ${p.description.length} characters (max 160)`);
  const out = join(root, "public", p.slug, "index.html");
  const html = build(p);
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`Wrote ${out} (${html.length} bytes)`);
}

