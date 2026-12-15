// Builds public/lash-try-on-for-salons/index.html, the page for lash artists and salons:
// what their own try-on link does, how clients use it and how to get one.
// Every feature listed here exists in the app (see src/config.js and public/salons/README.md).
// It reuses the look of the lash map guide (run `npm run guide` first). Run: npm run guide:salons
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES } from "../src/lib/lashStyles.js";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SLUG = "lash-try-on-for-salons";
const OUT = join(root, "public", SLUG, "index.html");
const URL = `https://lashtryon.com/${SLUG}/`;
const GA_ID = "G-R2H11EXNB8";
const UPDATED = "2026-12-15";

const guideHtml = readFileSync(join(root, "public", "lash-map-guide", "index.html"), "utf8");
const css = guideHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!css) throw new Error("Run npm run guide first: the lash map guide's styles are missing");

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const styleNames = LASH_STYLES.map((s) => s.name);

const FEATURES = [
  ["Your name, colours and lash menu", "The try-on shows your salon's name and brand colour, and only the styles you offer, with the one you want clients to see first already picked."],
  ["Book this look", "A button takes the client from the look they like straight to your booking page, with the style they chose added to the link. It works with any booking page that has a link, such as Fresha, Timely, Square, Vagaro or GlossGenius."],
  ["Looks sent to your WhatsApp or email", "Clients can send you the style and lash map they picked, from their own WhatsApp or email app. You see what they want before they sit in your chair."],
  ["Your before and after photos and reviews", "Show real sets you've done and what your clients said, right under the try-on. Only photos clients have agreed to share."],
  ["On your website or in your Instagram bio", "Put the link in your bio, stories or DMs, or place the try-on inside your own website with a short embed code. It opens in the Instagram, Facebook and TikTok browsers too."],
  ["Nothing for clients to install", "Clients don't download an app or make an account. Their photo is processed on their own phone and is never uploaded."],
];

const STEPS = [
  "A client opens your link from your bio, a DM or your website.",
  "They take a selfie or upload a photo, and see your styles on their own eyes.",
  "They switch styles, compare them side by side and adjust the lash map lengths.",
  "They book the look on your booking page, or send it to you on WhatsApp or by email.",
];

const FAQS = [
  {
    q: "What is a virtual lash try-on for salons?",
    a: "It's a link you share with clients that shows lash extension styles on their own selfie. With your salon's version, it shows your name, your lash menu and your booking button, so clients can pick a look and book it in one go.",
  },
  {
    q: "Does it help with lash consultations?",
    a: "Yes. Clients arrive knowing the style they want, and you can see it before the appointment if they send it to you. It turns \"I want them natural but fuller\" into a look you can both point at.",
  },
  {
    q: "Do my clients need to download an app?",
    a: "No. It works in the phone's browser, including the browsers inside Instagram, Facebook and TikTok. There's no sign-up.",
  },
  {
    q: "Are my clients' photos stored anywhere?",
    a: "No. The photo is processed on the client's own phone and is never uploaded to a server.",
  },
  {
    q: "Which lash styles can clients try?",
    a: `The try-on includes ${styleNames.slice(0, -1).join(", ")} and ${styleNames.at(-1)}. Your version can show only the ones on your menu.`,
  },
  {
    q: "Can I add it to my salon website?",
    a: "Yes. You get an embed code that places the try-on inside a page of your site, with a compact header so it fits your design.",
  },
  {
    q: "How do I get a version for my salon?",
    a: "Send us a message with your salon name and booking link. Lash artists in Australia, New Zealand, the US and elsewhere can ask.",
  },
];

const title = "Virtual Lash Try-On for Lash Salons and Lash Artists";
const description =
  "Give clients a lash try-on with your salon's name, lash menu and booking button. They preview styles on their own selfie, then book or send you the look. No app for clients.";

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${URL}#page`,
      name: title,
      description,
      url: URL,
      inLanguage: "en",
      dateModified: UPDATED,
      about: { "@id": `${URL}#app` },
    },
    {
      "@type": "WebApplication",
      "@id": `${URL}#app`,
      name: "Lash Try-On for salons",
      url: "https://lashtryon.com/",
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any (runs in the browser)",
      audience: { "@type": "BusinessAudience", name: "Lash salons and lash artists" },
      featureList: FEATURES.map(([h]) => h),
      publisher: { "@type": "Organization", name: "Lash Try-On", url: "https://lashtryon.com/" },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Lash Try-On", item: "https://lashtryon.com/" },
        { "@type": "ListItem", position: 2, name: "For lash salons", item: URL },
      ],
    },
    {
      "@type": "FAQPage",
      mainEntity: FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ],
};

const extraCss = `.features{display:grid;gap:14px;margin:16px 0 0;padding:0;list-style:none}@media(min-width:720px){.features{grid-template-columns:1fr 1fr}}.features li{border:1px solid rgba(0,0,0,.08);border-radius:14px;padding:14px 16px;background:#fff}.features h3{margin:0 0 6px;font-size:1.02rem}.features p{margin:0}.steps{margin:12px 0 0;padding-left:1.3em}.steps li{margin:6px 0}.cta .btn{margin:6px}.cta .btn.btn-ghost{background:transparent;color:#fff;border:1px solid #fff}.cta .btn.btn-ghost:hover{background:rgba(255,255,255,.12)}`;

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
<meta property="og:title" content="Lash try-on for your salon" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="https://lashtryon.com/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="Lash try-on for your salon" />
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
<header class="top"><a class="brand" href="/">Lash Try-On</a><a class="btn btn-sm" href="/#contact">Get it for your salon</a></header>
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / For lash salons</nav>
<main>
<article>
<h1>Lash try-on for lash salons and lash artists</h1>
<p class="lead">Let clients see your lash styles on their own selfie before they book. Your version shows your salon's name, your lash menu and your booking button, so a client can go from "which style suits me?" to a booked appointment in a few taps.</p>

<section class="panel" aria-labelledby="how-h">
<h2 id="how-h">How it works for your clients</h2>
<ol class="steps">${STEPS.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
</section>

<section aria-labelledby="features-h">
<h2 id="features-h">What your salon's version includes</h2>
<ul class="features">${FEATURES.map(([h, p]) => `<li><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ul>
</section>

<section class="panel" aria-labelledby="why-h">
<h2 id="why-h">Why it helps your bookings</h2>
<dl class="faq">
<dt>Fewer "what style do you want?" back-and-forth messages</dt><dd>Clients pick and send a look before the appointment, so the consultation starts from something you can both see.</dd>
<dt>Clients who are unsure get to try first</dt><dd>First-timers often hold back because they can't picture extensions on themselves. Seeing classic, hybrid or volume on their own eyes makes the choice easier.</dd>
<dt>Your Instagram traffic has somewhere to go</dt><dd>A try-on link in your bio gives people a reason to tap, and the booking button is right there when they like a look.</dd>
</dl>
</section>

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">Want a lash try-on for your salon?</h2>
<p>Send us your salon name and booking link and we'll set up your version. Or open the sample salon to see what clients see.</p>
<a class="btn" href="/#contact">Ask for your salon's version</a><a class="btn btn-ghost" href="/?s=example">See a sample salon</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions from lash artists</h2>
<dl>
${FAQS.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>

<section class="panel" aria-labelledby="more-h">
<h2 id="more-h">Guides to share with clients</h2>
<p><a href="/lash-map-guide/">Lash maps by eye shape</a>, with lengths in mm for almond, round, hooded and downturned eyes, and <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a> compared. For clients new to try-ons, there's <a href="/blog/how-to-try-on-lash-extensions-online/">how to try on lash extensions online</a>.</p>
</section>
</article>
</main>
<footer><a href="/">Lash Try-On</a> · <a href="/lash-map-guide/">Lash maps by eye shape</a> · <a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume lashes</a> · <a href="/blog/">Blog</a> · <a href="/about/">About</a></footer>
</div>
</body>
</html>
`;

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, html);
console.log(`Wrote ${OUT} (${html.length} bytes)`);
