// Builds public/about/index.html (what Lash Try-On is and who makes it) and public/llms.txt
// (a plain summary of the site for AI assistants). Every fact here is true of the app today:
// styles come from src/lib/lashStyles.js, salon features from src/config.js.
// It reuses the look of the lash map guide (run `npm run guide` first). Run: npm run guide:about
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES } from "../src/lib/lashStyles.js";
import { SITE_CSS, RAMPIFY_TAG, siteHeader, siteFooter } from "./site-chrome.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lashtryon.com";
const URL = `${SITE}/about/`;
const OUT = join(root, "public", "about", "index.html");
const LLMS = join(root, "public", "llms.txt");
const GA_ID = "G-R2H11EXNB8";
const UPDATED = "2026-12-15";
const MAKER = "Muhammad Anas";
const EMAIL = "anashanifdev@gmail.com";

const guideHtml = readFileSync(join(root, "public", "lash-map-guide", "index.html"), "utf8");
const css = guideHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!css) throw new Error("Run npm run guide first: the lash map guide's styles are missing");

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const names = LASH_STYLES.map((s) => s.name);
const styleList = `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;

const SUMMARY = `Lash Try-On (lashtryon.com) is a free virtual lash extension try-on that runs in the web browser. You upload a selfie or use your camera, and it draws ${names.length} lash extension styles onto your own eyes, with the lash map in millimetres, so you can choose a style before you book. Lash salons and lash artists can get their own version with their name, lash menu and booking button.`;

const FACTS = [
  ["What it is", "A virtual try-on and eyelash simulator for lash extensions: try lashes online in any phone or computer browser. No app to download and no sign-up."],
  ["Styles", `${names.length} styles drawn strand by strand: ${styleList}.`],
  ["Lash maps in mm", "Lengths are set at five points along the eye, as lash artists map them, and scaled from the size of your iris so 10 mm looks like 10 mm on your eye. Curl (J, B, C, CC, D, L, M), classic or 2D to 8D fans, and thickness can be changed."],
  ["Privacy", "Your photo is processed on your own device with Google MediaPipe face landmarks. It is never uploaded to a server."],
  ["Price for clients", "Free: trying styles, editing the lash map, saving and sharing a look."],
  ["For salons", "A salon version shows the salon's name, colours and lash menu, a Book button to its booking page, a way for clients to send their look by WhatsApp or email, before and after photos and reviews, and an embed code for the salon's website."],
  ["Made by", `${MAKER}, a full-stack web and app developer, who built it with feedback from working lash artists.`],
  ["Who it is for", "Clients choosing lash extensions, and lash artists and salons, mainly in Australia, New Zealand and the United States. The site is in English."],
];

const FAQS = [
  { q: "What is Lash Try-On?", a: SUMMARY },
  { q: "Who makes Lash Try-On?", a: `Lash Try-On is made by ${MAKER}, a full-stack web and app developer. It was shaped by feedback from lash artists who tested it with their clients.` },
  { q: "Is Lash Try-On free?", a: "Yes, for clients. Trying styles, adjusting the lash map and saving your look are free, with no sign-up. Salons can ask for their own branded version through the contact form." },
  { q: "Does Lash Try-On upload my photo?", a: "No. The face is found and the lashes are drawn in your own browser. Nothing is sent to a server, and nothing is kept after you close the page." },
  { q: "How is it different from a lash filter?", a: "A filter adds a fixed set of lashes for a fun photo. Lash Try-On draws real extension styles with real lengths in mm, curls and fan types, and gives you the lash map to take to your lash artist." },
];

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE}/#org`,
      name: "Lash Try-On",
      alternateName: ["LashTryOn", "lashtryon.com", "Virtual Lash Try-On"],
      url: `${SITE}/`,
      logo: `${SITE}/icon-512.png`,
      description: SUMMARY,
      founder: { "@id": `${URL}#maker` },
      email: EMAIL,
      contactPoint: { "@type": "ContactPoint", contactType: "customer support", email: EMAIL, availableLanguage: "English" },
      areaServed: ["AU", "NZ", "US", "GB", "CA"],
    },
    { "@type": "Person", "@id": `${URL}#maker`, name: MAKER, url: URL, jobTitle: "Full-stack web and app developer, maker of Lash Try-On", worksFor: { "@id": `${SITE}/#org` } },
    {
      "@type": "AboutPage",
      "@id": `${URL}#page`,
      url: URL,
      name: "About Lash Try-On",
      description: SUMMARY,
      inLanguage: "en",
      dateModified: UPDATED,
      about: { "@id": `${SITE}/#org` },
      mainEntity: { "@id": `${SITE}/#app` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Lash Try-On", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: "About", item: URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

const title = "About Lash Try-On: the free virtual lash extension try-on";
const description = `What Lash Try-On is, how it works and who makes it. Try ${names.length} lash extension styles on your selfie, with lash maps in mm. Free, private, in the browser.`;

const extraCss = `.facts-list{margin:12px 0 0;display:grid;gap:10px}.facts-list div{display:grid;gap:2px}@media(min-width:720px){.facts-list div{grid-template-columns:170px 1fr;gap:16px}}.facts-list dt{font-weight:700}.facts-list dd{margin:0}`;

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
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Lash Try-On" />
<meta property="og:url" content="${URL}" />
<meta property="og:title" content="About Lash Try-On" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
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
<style>${css}</style>
<style>${SITE_CSS}${extraCss}</style>
${RAMPIFY_TAG}
</head>
<body>
${siteHeader("about")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / About</nav>
<main id="content">
<article>
<p class="eyebrow">About</p>
<h1>About Lash Try-On</h1>
<p class="lead">${esc(SUMMARY)}</p>

<section class="panel" aria-labelledby="facts-h">
<h2 id="facts-h">Lash Try-On at a glance</h2>
<dl class="facts-list">
${FACTS.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("\n")}
</dl>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions about Lash Try-On</h2>
<dl>
${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>

<section class="panel" aria-labelledby="more-h">
<h2 id="more-h">Guides and pages</h2>
<p><a href="/lash-map-guide/">Lash maps by eye shape</a> · <a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume lashes</a> · <a href="/blog/">Blog</a> · <a href="/lash-try-on-for-salons/">For lash salons</a></p>
<p>Questions or a salon version: use the contact form on the <a href="/">home page</a> or email <a href="mailto:${EMAIL}?subject=Lash%20Try-On">${EMAIL}</a>.</p>
</section>
</article>
</main>
</div>
${siteFooter()}
</body>
</html>
`;

const llms = `# Lash Try-On

> ${SUMMARY}

Lash Try-On lives at ${SITE}/. It is a web app (React, Google MediaPipe face landmarks). It runs fully in the browser, needs no app download or account, and never uploads the user's photo.

## Key facts

${FACTS.map(([k, v]) => `- ${k}: ${v}`).join("\n")}

## Pages

- [Virtual lash try-on](${SITE}/): try lash extension styles on your own selfie, free
- [Virtual nail try-on](${SITE}/nails/): try nail colours, nail art, finishes and shapes on your own hand with the live camera or a photo, free
- [About Lash Try-On](${SITE}/about/): what it is, how it works and who makes it
- [Lash maps by eye shape](${SITE}/lash-map-guide/): lash maps in mm for almond, round, hooded, monolid, downturned and upturned eyes
- [Lash map for hooded eyes](${SITE}/lash-map-for-hooded-eyes/): open eye, doll eye and softer cat eye maps in mm for hooded eyes, which curl to ask for, and what all 13 styles do on hooded lids
- [Lash map for almond eyes](${SITE}/lash-map-for-almond-eyes/): cat eye, natural, squirrel and wispy maps in mm for almond eyes, hooded and downturned almond eyes, and what all 13 styles do on almond eyes
- [Lash map for round eyes](${SITE}/lash-map-for-round-eyes/): squirrel, cat eye and natural maps in mm for round eyes, why a doll eye makes them rounder, and what all 13 styles do on round eyes
- [Lash map for downturned eyes](${SITE}/lash-map-for-downturned-eyes/): doll eye, squirrel and lifted cat eye maps in mm for downturned eyes, the CC or D curl, and what all 13 styles do on downturned eyes
- [Lash map for monolid eyes](${SITE}/lash-map-for-monolid-eyes/): natural, open eye and doll eye maps in mm for monolid eyes, why an L or M curl matters, and what all 13 styles do on monolids
- [Lash extension styles](${SITE}/lash-extension-styles/): all 13 lash extension styles, from natural and cat eye to wispy and mega volume, each with its lash map in mm, curl and the eye shapes it suits
- [Classic vs hybrid vs volume lashes](${SITE}/classic-vs-hybrid-vs-volume-lashes/): the lash extension types compared, with 2D to 8D fans explained
- [Lash try-on for salons](${SITE}/lash-try-on-for-salons/): what a salon's own version includes and how clients use it
- [Best virtual lash try-on apps and websites, compared](${SITE}/blog/best-virtual-lash-try-on/): Lash Try-On, LightX, LashMuse, Lash Create and Perfect Corp compared on price, app or browser, lash maps in mm and photo privacy
- [How to try on lash extensions online](${SITE}/blog/how-to-try-on-lash-extensions-online/): a step-by-step guide to previewing lash styles on your selfie before you book
- [Eyelash salon simulator](${SITE}/blog/eyelash-extension-simulator/): play the lash artist on your own selfie (set, lash map in mm, curl, thickness), the kinds of eyelash simulator and five checks for a realistic one
- [Wispy lash map](${SITE}/blog/wispy-lash-map/): a wispy lash map in mm, spike lengths and where to place spikes for each eye shape
- [Cat eye lash map](${SITE}/blog/cat-eye-lash-map/): a cat eye lash map in mm, softer and bolder versions, and which eye shapes it suits
- [Doll eye lash map](${SITE}/blog/doll-eye-lash-map/): a doll eye lash map in mm, the softer open eye map, doll eye vs cat eye, and which eye shapes it suits
- [Squirrel lash map](${SITE}/blog/squirrel-lash-map/): a squirrel lash map in mm, why the peak sits where the iris ends, squirrel vs cat eye vs fox eye, and which eye shapes it suits
- [Hybrid lash map](${SITE}/blog/hybrid-lash-map/): a hybrid lash map in mm, how classic lashes and fans are mixed, and cat eye or doll eye hybrids
- [C curl vs D curl lashes](${SITE}/blog/c-curl-vs-d-curl-lashes/): the difference between C and D curl lash extensions, why D looks shorter, which curl suits each eye shape, and where CC, L and M fit
- [Nail colors for your skin tone](${SITE}/blog/nail-colors-for-skin-tone/): which nail colors suit warm, cool and neutral undertones, and how to tell your undertone from your hand
- [Best nail colors for pale skin](${SITE}/blog/nail-colors-for-pale-skin/): soft and deep nail colors for pale and fair skin, the right red and nude for each undertone, and how to try them on your hand
- [Best nail colors for dark skin](${SITE}/blog/nail-colors-for-dark-skin/): brights, metallics, deep shades and brown nudes for dark and brown skin, the right red for each undertone, and how to try them on your hand
- [What color nails should I get?](${SITE}/blog/what-color-nails-should-i-get/): how to pick a nail color by occasion, season, skin undertone, nail length and how long it has to last, with quick picks and shades that go with everything
- [Try nail designs on your hand](${SITE}/blog/try-nail-designs-on-your-hand/): how to try nail art designs, colours, finishes and shapes on a photo of your own hand, free in the browser, and what a try-on can't show
- [Nail shapes for your hands](${SITE}/blog/nail-shapes-for-your-hands/): which nail shape suits short or long fingers, wide or narrow nail beds and busy hands, almond vs coffin, oval vs squoval

## Contact

- Email: ${EMAIL}
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
writeFileSync(LLMS, llms);
console.log(`Wrote ${OUT} (${html.length} bytes) and ${LLMS} (${llms.length} bytes)`);
