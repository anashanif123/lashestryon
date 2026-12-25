// Builds public/lash-map-guide/index.html, a plain HTML page (no JavaScript needed to read it),
// from the same lash styles the try-on uses, so the maps on the guide always match the app.
// Run it after changing a style in src/lib/lashStyles.js:  npm run guide
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { specText } from "../src/lib/lashStyles.js";
import { style, esc, mmList, mapSvg, SHAPES, GUIDE_CSS } from "./lash-map-shared.mjs";
import { SITE_CSS, RAMPIFY_TAG, siteHeader, siteFooter, AUTHOR, PUBLISHER, byline, howMade } from "./site-chrome.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(root, "public", "lash-map-guide", "index.html");
const URL = "https://lashtryon.com/lash-map-guide/";
const GA_ID = "G-R2H11EXNB8"; // same GA4 stream as the try-on
const UPDATED = "2026-12-14";

// Eye shapes with a page of their own (scripts/eye-shape-pages.mjs).
const EYE_PAGE = { hooded: "lash-map-for-hooded-eyes", almond: "lash-map-for-almond-eyes", round: "lash-map-for-round-eyes", downturned: "lash-map-for-downturned-eyes", monolid: "lash-map-for-monolid-eyes" };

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
  const page = EYE_PAGE[sh.id]
    ? `<p class="more-maps"><a href="/${EYE_PAGE[sh.id]}/">More maps for ${esc(sh.name.toLowerCase())}, and what all 13 styles do on them</a></p>`
    : "";
  return `<section class="shape" id="${sh.id}" aria-labelledby="${sh.id}-h">
  <h2 id="${sh.id}-h">Lash map for ${esc(sh.name.toLowerCase())}</h2>
  <p class="look"><strong>How to tell:</strong> ${esc(sh.look)}</p>
  <p>${esc(sh.why)}</p>
  <div class="maps">${cards}</div>
  ${curlNote}
  <dl class="facts"><div><dt>Curl</dt><dd>${esc(sh.curl)}</dd></div><div><dt>Go easy on</dt><dd>${esc(sh.avoid)}</dd></div></dl>
  ${page}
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
      author: AUTHOR,
      publisher: PUBLISHER,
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
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Manrope:wght@400..800&display=swap" rel="stylesheet" />
<script type="application/ld+json">${JSON.stringify(jsonLd)}</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=${GA_ID}"></script>
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag("js",new Date());gtag("config","${GA_ID}",{anonymize_ip:true});</script>
<style>
${GUIDE_CSS}
</style>
<style>${SITE_CSS}</style>
${RAMPIFY_TAG}
</head>
<body>
${siteHeader("maps")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / Lash maps by eye shape</nav>
<main id="content">
<article>
<p class="eyebrow">Lash map guide</p>
<h1>Lash maps by eye shape</h1>
<p class="lead">The right lash map depends on the shape of your eyes. Below are starting maps in millimetres for almond, round, hooded, downturned, upturned and monolid eyes, with the curl to ask for and what to go easy on.</p>
${byline(`Updated ${new Date(UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}`)}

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
<p>So <strong>8-9-10-12-13</strong> is 8 mm at the inner corner rising to 13 mm at the outer corner. Where the longest number sits decides the look: near the outside for a <a href="/blog/cat-eye-lash-map/">cat eye</a>, in the middle for a <a href="/blog/doll-eye-lash-map/">doll eye</a>.</p>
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
${howMade()}
</article>
</main>
</div>
${siteFooter("These maps are starting points to discuss with your lash artist, who will fit them to your natural lashes.")}
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${html.length} bytes)`);
