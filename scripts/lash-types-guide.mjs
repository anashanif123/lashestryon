// Builds public/classic-vs-hybrid-vs-volume-lashes/index.html, a plain HTML comparison page,
// from the same lash styles the try-on uses, so the specs always match the app.
// It reuses the look of the lash map guide (run `npm run guide` first). Run: npm run guide:types
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES, specText } from "../src/lib/lashStyles.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SLUG = "classic-vs-hybrid-vs-volume-lashes";
const OUT = join(root, "public", SLUG, "index.html");
const URL = `https://lashtryon.com/${SLUG}/`;
const GA_ID = "G-R2H11EXNB8";
const UPDATED = "2026-12-15";

const guideHtml = readFileSync(join(root, "public", "lash-map-guide", "index.html"), "utf8");
const css = guideHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!css) throw new Error("Run npm run guide first: the lash map guide's styles are missing");

const style = (id) => {
  const s = LASH_STYLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown style ${id}`);
  return s;
};
const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// One natural lash seen close up, with the extensions the set puts on it: 1 for classic,
// a fan of 2D to 8D for volume. Hybrid alternates the two along the lash line.
function fanSvg(fans, label) {
  const W = 300, H = 130, baseY = 118;
  const groups = fans
    .map((fan, gi) => {
      const cx = (W / (fans.length + 1)) * (gi + 1);
      const spread = fan > 1 ? 0.55 : 0;
      const lines = Array.from({ length: fan }, (_, i) => {
        const a = fan > 1 ? -spread / 2 + (spread * i) / (fan - 1) : 0;
        const x2 = cx + Math.sin(a) * 92, y2 = baseY - Math.cos(a) * 92;
        return `<line x1="${cx.toFixed(1)}" y1="${baseY}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" class="lash"/>`;
      }).join("");
      return `${lines}<text x="${cx.toFixed(1)}" y="${baseY + 11}" class="end" text-anchor="middle">${fan === 1 ? "1 lash" : fan + "D fan"}</text>`;
    })
    .join("");
  return `<svg viewBox="0 0 ${W} ${H + 4}" role="img" aria-label="${esc(label)}">${groups}</svg>`;
}

const TYPES = [
  {
    id: "classic",
    name: "Classic lashes",
    styleId: "natural",
    fans: [1, 1, 1],
    what: "One extension is glued to each natural lash. The result looks like your own lashes, only longer and darker, a bit like a coat of mascara.",
    suits: "Clients who want a natural look, have plenty of healthy natural lashes, or are trying extensions for the first time.",
    notFor: "Sparse or gappy natural lashes, because classic lashes can only add length where a lash already grows.",
  },
  {
    id: "hybrid",
    name: "Hybrid lashes",
    styleId: "hybrid",
    fans: [1, 3, 1],
    what: "A mix of classic lashes and light handmade fans along the same lash line. It adds texture and fills small gaps while still looking soft.",
    suits: "Clients who find classic too subtle but don't want a heavy, dark lash line. It's the most common middle ground.",
    notFor: "Anyone who wants a very clean, uniform look. The mix of single lashes and fans gives a slightly textured finish.",
  },
  {
    id: "volume",
    name: "Volume lashes",
    styleId: "volume",
    fans: [5, 5, 5],
    what: "A fan of very fine extensions, usually 2D to 6D, is placed on each natural lash. Because each lash is so fine, the fan stays light while making the lash line look full and dark.",
    suits: "Sparse natural lashes, clients who want a dramatic or glam look, and anyone who wants the look of eyeliner without wearing it.",
    notFor: "Clients who want a barely-there look. Volume is designed to be noticed.",
  },
  {
    id: "mega-volume",
    name: "Mega volume lashes",
    styleId: "mega-volume",
    fans: [8, 8],
    what: "The densest option: fans of 6D or more made from ultra-fine extensions, for a very dark, full lash line.",
    suits: "Clients who want maximum drama and have strong, healthy natural lashes to carry it.",
    notFor: "Weak or very fine natural lashes. Your artist will judge whether your lashes can hold the weight.",
  },
];

const FAQS = [
  {
    q: "What is the difference between classic, hybrid and volume lashes?",
    a: "Classic puts one extension on each natural lash. Volume puts a fan of several very fine extensions on each natural lash. Hybrid mixes the two along the lash line. Classic looks the most natural, volume the fullest, and hybrid sits in between.",
  },
  {
    q: "Are volume lashes heavier than classic lashes?",
    a: "Not when they are done well. Volume extensions are much finer than classic ones, so a fan of them can weigh about the same as one thicker classic lash. That's why the thickness has to drop as the fan gets bigger.",
  },
  {
    q: "Which lash type looks the most natural?",
    a: "Classic, especially in a natural map with a C curl. A light hybrid is the next most natural.",
  },
  {
    q: "Which is better for sparse lashes, classic or volume?",
    a: "Usually volume or hybrid. Classic can only lengthen lashes you already have, while fans spread across the gaps and make the lash line look fuller.",
  },
  {
    q: "What do 2D, 3D and 5D mean?",
    a: "The number of extensions in each fan. A 3D fan is three extensions placed on one natural lash. Higher numbers look fuller and use finer extensions.",
  },
  {
    q: "Can I see classic, hybrid and volume on my own eyes before booking?",
    a: "Yes. Upload a selfie to Lash Try-On and switch between classic, hybrid and volume styles on your own eyes. It's free, and your photo stays on your phone.",
  },
];

const tableRows = TYPES.map((t) => {
  const s = style(t.styleId);
  const per = s.fan > 1 ? (s.fanEvery > 1 ? `1 lash or a ${s.fan}D fan` : `${s.fan}D fan`) : "1 lash";
  return `<tr><th scope="row"><a href="#${t.id}">${esc(t.name.replace(" lashes", ""))}</a></th><td>${esc(per)}</td><td><span class="mm-cell">${s.thickness.toFixed(2)} mm</span></td><td>${esc(s.blurb)}</td></tr>`;
}).join("");

function typeSection(t) {
  const s = style(t.styleId);
  return `<section class="shape" id="${t.id}" aria-labelledby="${t.id}-h">
  <h2 id="${t.id}-h">${esc(t.name)}</h2>
  <p>${esc(t.what)}</p>
  <figure class="map-card">${fanSvg(t.fans, `${t.name}: extensions placed on each natural lash`)}<figcaption><strong>Our ${esc(s.name.toLowerCase())} style in the try-on</strong><span class="spec">${esc(specText(s))}</span></figcaption></figure>
  <dl class="facts"><div><dt>Good for</dt><dd>${esc(t.suits)}</dd></div><div><dt>Think twice if</dt><dd>${esc(t.notFor)}</dd></div></dl>
</section>`;
}

const title = "Classic vs Hybrid vs Volume Lashes: Differences and Which to Choose";
const description =
  "Classic, hybrid, volume and mega volume lash extensions compared: how many lashes per natural lash, thickness, the look and who each suits. Try all of them on your selfie, free.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Article",
      "@id": `${URL}#article`,
      headline: "Classic vs hybrid vs volume lashes",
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
        { "@type": "ListItem", position: 2, name: "Classic vs hybrid vs volume lashes", item: URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

const extraCss = `.map-card{margin:16px 0 0}.map-card svg{max-width:340px;margin:0 auto}`;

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
<meta property="og:title" content="Classic vs hybrid vs volume lashes" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="https://lashtryon.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Classic vs hybrid vs volume lashes" />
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
<style>${css}${extraCss}</style>
</head>
<body>
<div class="wrap">
<header class="top"><a class="brand" href="/">Lash Try-On</a><a class="btn btn-sm" href="/">Try on your selfie</a></header>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / Classic vs hybrid vs volume lashes</nav>
<main>
<article>
<h1>Classic vs hybrid vs volume lashes</h1>
<p class="lead">The short answer: classic is one extension per natural lash and looks the most natural, volume is a fan of fine extensions per lash and looks the fullest, and hybrid mixes the two. Here's how they compare and how to pick.</p>
<p class="updated">Updated ${new Date(UPDATED).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</p>

<section class="panel" aria-labelledby="quick-h">
<h2 id="quick-h">At a glance</h2>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Type</th><th scope="col">On each natural lash</th><th scope="col">Thickness</th><th scope="col">Look</th></tr></thead>
<tbody>${tableRows}</tbody>
</table></div>
<p class="note">Thickness is what our try-on uses for each style. The bigger the fan, the finer each extension has to be, so the natural lash isn't overloaded.</p>
</section>

${TYPES.map(typeSection).join("\n")}

<section class="panel" aria-labelledby="choose-h">
<h2 id="choose-h">How to choose</h2>
<dl class="faq">
<dt>Want people to think they're your own lashes?</dt><dd>Classic, or a light hybrid.</dd>
<dt>Natural lashes sparse or gappy?</dt><dd>Hybrid or volume, because fans fill the gaps that classic can't.</dd>
<dt>Want a dark, eyeliner-like lash line?</dt><dd>Volume, or mega volume for full glam.</dd>
<dt>Not sure?</dt><dd>Start with hybrid. It's easy to go lighter or fuller at your next appointment. The shape of the set comes from the lash map, which you can match to your eyes in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide.</dd>
</dl>
</section>

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">See classic, hybrid and volume on your own eyes</h2>
<p>Upload a selfie and switch between every type on this page. It's free, and your photo never leaves your phone.</p>
<a class="btn" href="/">Try lashes on your selfie</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about lash types</h2>
<dl>
${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>
</article>
</main>
<footer>These are general guides. Your lash artist will choose the type and thickness your natural lashes can safely hold. <a href="/">Lash Try-On</a> · <a href="/lash-map-guide/">Lash maps by eye shape</a> · <a href="/lash-try-on-for-salons/">For lash salons</a> · <a href="/blog/">Blog</a> · <a href="/about/">About</a></footer>
</div>
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${html.length} bytes)`);
