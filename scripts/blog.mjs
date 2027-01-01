// Builds the blog: public/blog/index.html and one page per post in public/blog/<slug>/index.html.
// Plain HTML (no JavaScript needed to read it), in the same look as the lash map guide
// (run `npm run guide` first). Every feature a post mentions exists in the app; specs come
// from src/lib/lashStyles.js so they always match the try-on. Run: npm run guide:blog
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { LASH_STYLES, CURLS, curlTurns, specText } from "../src/lib/lashStyles.js";
import { NAIL_COLORS, NAIL_LOOKS, BY_UNDERTONE, BY_DEPTH, colorsForSkin, colorName } from "../src/lib/nailPalette.js";
import { NAIL_SHAPES, NAIL_LENGTHS, NAIL_DESIGNS, NAIL_FINISHES } from "../src/lib/nailRenderer.js";
import { SITE_CSS, RAMPIFY_TAG, siteHeader, siteFooter, AUTHOR, PUBLISHER, byline, howMade } from "./site-chrome.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const SITE = "https://lashtryon.com";
const GA_ID = "G-R2H11EXNB8";

const guideHtml = readFileSync(join(root, "public", "lash-map-guide", "index.html"), "utf8");
const css = guideHtml.match(/<style>([\s\S]*?)<\/style>/)?.[1];
if (!css) throw new Error("Run npm run guide first: the lash map guide's styles are missing");

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const style = (id) => {
  const s = LASH_STYLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown style ${id}`);
  return s;
};
const spec = (id) => specText(style(id));
const niceDate = (d) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// Nail colour helpers: shade lists come from src/lib/nailPalette.js, the same picks the nail try-on shows.
const swatch = (hex) => `<span class="sw" style="background:${hex}" aria-hidden="true"></span>`;
const picks = (undertone) => {
  const list = colorsForSkin({ undertone, depth: "medium" }).filter((c) => BY_UNDERTONE[undertone].includes(c.name));
  if (list.length !== BY_UNDERTONE[undertone].length) throw new Error(`Nail picks for ${undertone} changed`);
  return list;
};
const nailList = (undertone, n) => {
  const names = picks(undertone).slice(0, n).map((c) => c.name.toLowerCase());
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
};
const nailTable = (undertone) => `<div class="table-scroll"><table>
<thead><tr><th scope="col">Shade</th><th scope="col">Group in the try-on</th></tr></thead>
<tbody>
${picks(undertone).map((c) => `<tr><td>${swatch(c.hex)}<strong>${esc(c.name)}</strong></td><td>${esc(c.group)}</td></tr>`).join("\n")}
</tbody>
</table></div>`;
const NUDES = ["Sand", "Nude", "Latte", "Mocha", "Espresso"].map((n) => {
  const c = NAIL_COLORS.find((x) => x.name === n);
  if (!c) throw new Error(`Missing nude ${n}`);
  return c;
});

// Nail shape helpers: shape and length names come from src/lib/nailRenderer.js, the same ones the nail try-on shows.
const shapeName = (id) => {
  const s = NAIL_SHAPES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown nail shape ${id}`);
  return s.name;
};
const joinAnd = (names) => (names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
const shapeNames = (ids) => joinAnd(ids.map((id) => shapeName(id).toLowerCase()));
const lengthNames = () => joinAnd(NAIL_LENGTHS.map((l) => l.name.toLowerCase()));
const SHAPE_GUIDE = [
  { id: "round", look: "Follows the curve of your fingertip", length: "Any, best on short nails" },
  { id: "oval", look: "A soft egg shape, rounded all across the tip", length: "Short to medium" },
  { id: "squoval", look: "A straight edge with rounded corners", length: "Any" },
  { id: "square", look: "Straight sides and a flat edge with sharp corners", length: "Any" },
  { id: "almond", look: "Slim sides that taper to a soft, rounded point", length: "Medium or longer" },
  { id: "coffin", look: "Tapered sides with a flat tip, also called ballerina", length: "Long, usually extensions" },
  { id: "stiletto", look: "Tapers to a sharp point", length: "Long, usually extensions" },
];
if (SHAPE_GUIDE.length !== NAIL_SHAPES.length || NAIL_SHAPES.some((s) => !SHAPE_GUIDE.find((g) => g.id === s.id))) {
  throw new Error("Nail shapes in the try-on changed: update SHAPE_GUIDE");
}
const TREND_SHAPES = joinAnd(
  ["milky-french", "classic-red", "marble", "matte-black"].map((id) => {
    const l = NAIL_LOOKS.find((x) => x.id === id);
    if (!l) throw new Error(`Missing nail look ${id}`);
    return `${l.name} on ${shapeName(l.look.shape).toLowerCase()} nails`;
  }),
);

// Nail design helpers for the "try nail designs" post: design, finish and look names come from src/lib.
const DESIGN_NOTES = {
  solid: "One even colour over the whole nail",
  french: "A nude base with a coloured tip, classic in white",
  ombre: "The second colour at the cuticle fading into the main colour at the tip",
  glitter: "Fine light and dark sparkle all over the nail",
  chrome: "A mirror-like shine that runs across the nail",
  "cat-eye": "A dark base with a soft diagonal band of light, like magnetic polish",
  aura: "A soft glow of the second colour in the middle of the nail",
  marble: "Thin, veined lines of the second colour, like stone",
  "half-moon": "A crescent of the second colour at the base of the nail",
  dots: "Small dots of the second colour",
  hearts: "Little hearts in the second colour",
  stars: "Small stars in the second colour",
  leopard: "Leopard spots in the second colour",
  swirl: "Flowing swirls of the second colour",
  gem: "One stone near the cuticle with a sparkle",
};
if (NAIL_DESIGNS.length !== Object.keys(DESIGN_NOTES).length || NAIL_DESIGNS.some((d) => !DESIGN_NOTES[d.id])) {
  throw new Error("Nail designs in the try-on changed: update DESIGN_NOTES");
}
const nameOf = (list, id) => list.find((x) => x.id === id)?.name ?? id;
const shadeOf = (hex) => (String(hex).toLowerCase() === "#ffffff" ? "white" : colorName(hex).toLowerCase());
const designOf = (id) => (id === "french" ? "French tip" : nameOf(NAIL_DESIGNS, id).toLowerCase());
const lookText = (l) => {
  const parts = [
    l.look.design === "solid" ? `solid ${shadeOf(l.look.color)}` : `${designOf(l.look.design)} in ${shadeOf(l.look.color)}`,
    nameOf(NAIL_FINISHES, l.look.finish).toLowerCase(),
    `${nameOf(NAIL_LENGTHS, l.look.length).toLowerCase()} ${nameOf(NAIL_SHAPES, l.look.shape).toLowerCase()} nails`,
  ];
  return `${parts.join(", ")}${l.accent ? `, with ${l.accent.design === "solid" ? shadeOf(l.accent.color) : designOf(l.accent.design)} ring fingers` : ""}.`;
};
const ACCENT_LOOKS = joinAnd(NAIL_LOOKS.filter((l) => l.accent).map((l) => l.name.toLowerCase()));

// Pale skin helpers for the "nail colors for pale skin" post: every shade must exist in src/lib/nailPalette.js.
const shade = (name) => {
  const c = NAIL_COLORS.find((x) => x.name === name);
  if (!c) throw new Error(`Missing nail colour ${name}: update the pale skin post`);
  return c;
};
const shadeTable = (rows, why = "Why it works on pale skin") => `<div class="table-scroll"><table>
<thead><tr><th scope="col">Shade</th><th scope="col">Group in the try-on</th><th scope="col">${esc(why)}</th></tr></thead>
<tbody>
${rows.map(([n, why]) => { const c = shade(n); return `<tr><td>${swatch(c.hex)}<strong>${esc(c.name)}</strong></td><td>${esc(c.group)}</td><td>${esc(why)}</td></tr>`; }).join("\n")}
</tbody>
</table></div>`;
const PALE_SOFT_NOTES = {
  "Ballet pink": "A sheer, cool pink that looks clean and close to the nail",
  "Strawberry milk": "A milky pink with a little warmth, soft without looking washed out",
  Lilac: "A pale purple that reads fresh on fair, rosy skin",
};
if (BY_DEPTH.fair.some((n) => !PALE_SOFT_NOTES[n]) || Object.keys(PALE_SOFT_NOTES).length !== BY_DEPTH.fair.length) {
  throw new Error("Fair-skin shades in nailPalette.js changed: update PALE_SOFT_NOTES");
}
const PALE_SOFT = [...BY_DEPTH.fair.map((n) => [n, PALE_SOFT_NOTES[n]]), ["Milky white", "Softer than stark white, and the base of the milky French and glazed donut looks"], ["Rose", "A muted pink that adds a little colour without much contrast"]];
const PALE_DEEP = [
  ["Burgundy", "Deep wine red: high contrast on fair skin, and easy to wear in winter"],
  ["Cherry mocha", "A brown-red that looks rich rather than harsh"],
  ["Navy", "Softer than black, with the same crisp contrast"],
  ["Plum", "A deep purple, especially good on cool, pink skin"],
  ["Emerald", "A deep green that suits warm and olive-leaning fair skin"],
  ["Black", "The strongest contrast; try it matte or on short nails first"],
];

// Dark skin helpers for the "nail colors for dark skin" post: every shade must exist in src/lib/nailPalette.js.
const DARK_BRIGHT_NOTES = {
  "Hot pink": "A vivid pink that glows against brown and deep skin",
  Gold: "Warm metallic shine that looks rich on deep skin, plain or as an accent nail",
  "Milky white": "A soft white with strong contrast, cleaner than stark white",
  Cobalt: "A bright, saturated blue that stands out without looking harsh",
};
if (BY_DEPTH.deep.some((n) => !DARK_BRIGHT_NOTES[n]) || Object.keys(DARK_BRIGHT_NOTES).length !== BY_DEPTH.deep.length) {
  throw new Error("Deep-skin shades in nailPalette.js changed: update DARK_BRIGHT_NOTES");
}
const DARK_BRIGHT = [
  ...BY_DEPTH.deep.map((n) => [n, DARK_BRIGHT_NOTES[n]]),
  ["Tangerine", "A juicy orange, best on warm brown skin and in summer"],
  ["Butter yellow", "A soft yellow that looks fresh on deep skin, where it can wash out fair skin"],
];
const DARK_DEEP = [
  ["Burgundy", "A tonal wine red that looks rich rather than bold on deep skin"],
  ["Plum", "A deep purple, especially good on cool brown skin"],
  ["Emerald", "A jewel green that suits warm and olive-leaning brown skin"],
  ["Navy", "A deep blue that reads softer than black"],
  ["Black", "Glossy or matte, a classic that looks sleek on deep skin"],
];

// "What color nails should I get" helpers: every shade and look must exist in src/lib/nailPalette.js.
const lookName = (id) => {
  const l = NAIL_LOOKS.find((x) => x.id === id);
  if (!l) throw new Error(`Missing nail look ${id}: update the what-color post`);
  return l.name;
};
const WHICH_QUIZ = [
  ["Something safe for work", ["Ballet pink", "Milky white", "Nude"], "milky-french"],
  ["A classic that never dates", ["Classic red", "Cherry", "Burgundy"], "classic-red"],
  ["A soft, clean look", ["Strawberry milk", "Rose", "Milky white"], "glazed-donut"],
  ["Something cosy for winter", ["Burgundy", "Cherry mocha", "Plum"], "cherry-mocha"],
  ["Fresh colour for spring", ["Lilac", "Baby blue", "Sage"], "sage-moon"],
  ["Bright and fun for summer", ["Coral", "Tangerine", "Hot pink"], "butter"],
  ["Bold and edgy", ["Black", "Navy", "Emerald"], "matte-black"],
  ["A bit of sparkle for a party", ["Navy", "Gold", "Silver"], "party-glitter"],
];
const WHICH_WINTER = ["Burgundy", "Cherry mocha", "Plum", "Navy", "Emerald"];
const WHICH_SAFE = [
  ["Milky white", "Soft and clean, and less stark than pure white"],
  ["Nude", "Close to many skin tones, so it reads as neat bare nails"],
  ["Ballet pink", "A sheer pink that hides chips and regrowth well"],
  ["Classic red", "A true red that suits most undertones and outfits"],
  ["Black", "Goes with any colour, glossy or matte"],
];
for (const n of [...WHICH_QUIZ.flatMap(([, s]) => s), ...WHICH_WINTER, ...WHICH_SAFE.map(([n]) => n)]) shade(n);
WHICH_QUIZ.forEach(([, , l]) => lookName(l));

// Curl helpers for the "C curl vs D curl" post: angles and shapes come from CURLS and curlTurns in
// src/lib/lashStyles.js, the same ones the try-on uses to draw lashes on the photo.
const CURL_LEN = 11;
const curlShape = (id) => {
  if (!CURLS[id]) throw new Error(`Unknown curl ${id}`);
  const turns = curlTurns(id, 28);
  const seg = CURL_LEN / turns.length;
  const pts = [[0, 0]];
  for (const a of turns) {
    const [x, y] = pts.at(-1);
    pts.push([x + Math.cos(a) * seg, y + Math.sin(a) * seg]);
  }
  const [rx, ry] = pts.at(-1);
  return { pts, reach: rx.toFixed(1), lift: ry.toFixed(1) };
};
const curlFigure = (id) => {
  const { pts } = curlShape(id);
  const s = 15; // px per mm
  const ox = 34;
  const oy = 160;
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${(ox + x * s).toFixed(1)} ${(oy - y * s).toFixed(1)}`).join("");
  return `<figure class="map-card"><svg viewBox="0 0 220 190" role="img" aria-label="${esc(CURLS[id].label)} curl from the side: an ${CURL_LEN} mm lash bending about ${CURLS[id].angle} degrees"><path d="M${ox - 16} ${oy + 10}Q${ox} ${oy + 6} ${ox} ${oy}" class="lid"/><path d="${d}" class="lash" fill="none"/><text x="${ox}" y="${oy + 24}" class="end">lash line</text></svg><figcaption><strong>${esc(CURLS[id].label)} curl</strong><span class="spec">About ${CURLS[id].angle}° · ${CURL_LEN} mm</span><span class="blurb">${esc(CURLS[id].note)}</span></figcaption></figure>`;
};

const extraCss = `.steps{padding-left:1.3em}.steps>li{margin:0 0 10px}.answer{font-size:1.06rem;margin:0}.answer strong{color:var(--ink)}
.toc{font-size:.95rem;background:var(--panel);border:1px solid var(--line);border-radius:20px;padding:18px 22px;box-shadow:var(--shadow-sm)}.toc strong{font-size:.75rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted)}.toc ol{margin:6px 0 0;padding-left:1.3em}.toc li{margin:3px 0}
article h2{margin-top:1.4em}article .panel h2,article .cta h2,article .faq h2{margin-top:0}
.code{font-variant-numeric:tabular-nums;font-weight:600;color:var(--accent);white-space:nowrap}
.check{list-style:none;padding:0}.check li{padding-left:1.6em;position:relative;margin:6px 0}.check li::before{content:"✓";position:absolute;left:0;color:var(--accent);font-weight:700}
.posts{list-style:none;padding:0;display:grid;gap:16px}.posts li{background:var(--panel);border:1px solid var(--line);border-radius:18px;padding:20px}
.posts li{transition:transform .25s var(--ease),box-shadow .25s var(--ease)}.posts li:hover{transform:translateY(-3px);box-shadow:var(--shadow-md)}.posts h2{font-size:1.75rem;margin:0 0 .3em}.posts h2 a{color:var(--ink);text-decoration:none}.posts h2 a:hover{color:var(--accent)}.posts p{margin:.3em 0}
.sw{display:inline-block;width:1em;height:1em;border-radius:50%;border:1px solid var(--line);vertical-align:-2px;margin-right:8px}
.related{display:grid;gap:10px;padding:0;list-style:none}@media(min-width:640px){.related{grid-template-columns:1fr 1fr}}.related a{display:block;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:12px 14px;text-decoration:none;font-weight:600}`;

// ---------- Posts ----------

const POSTS = [
  {
    slug: "what-color-nails-should-i-get",
    published: "2027-01-01",
    updated: "2027-01-01",
    title: "What Color Nails Should I Get? How to Pick Your Next Shade",
    seoTitle: "What Color Nails Should I Get? A Quick Guide to Picking a Shade",
    description:
      "What color nails should you get? Pick by occasion, season, skin undertone, nail length and how long you need it to last, then try your top three on your hand.",
    ogTitle: "What color nails should I get? How to pick your next shade",
    lead:
      "Standing in front of a wall of polish with no idea what to pick is normal. It gets easier if you answer a few quick questions in order: what the nails are for, what time of year it is, what your skin's undertone is, how long your nails are and how long the colour has to last. Here's how each one narrows it down, a table you can use like a quiz, and how to see your top three on a photo of your own hand before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> if you can't decide, go with a shade that works almost anywhere: ${joinAnd(WHICH_SAFE.map(([n]) => n.toLowerCase()))}. To choose something with more personality, pick by occasion first, then season, then let your undertone choose the version: golden and orange-based shades for warm skin, blue-based ones for cool skin. Narrow it to three, then see them on your own hand in the free <a href="/nails/">nail try-on</a>.</p>`,
    toc: [
      ["quiz", "Quick picks: if you want this, try that"],
      ["occasion", "Start with what the nails are for"],
      ["season", "Match the season"],
      ["undertone", "Let your undertone pick the version"],
      ["length", "Think about length and shape"],
      ["last", "How long does it need to last?"],
      ["safe", "Shades that go with everything"],
      ["try", "Still stuck? Try your top three"],
    ],
    body: () => `
<h2 id="quiz">Quick picks: if you want this, try that</h2>
<p>Find the line that sounds most like you. Every shade and look here is in the nail try-on, so you can check it on your hand straight after.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">If you want…</th><th scope="col">Try these shades</th><th scope="col">Ready-made look to start from</th></tr></thead>
<tbody>
${WHICH_QUIZ.map(([want, shades, look]) => `<tr><td><strong>${esc(want)}</strong></td><td>${shades.map((n) => `${swatch(shade(n).hex)}${esc(n)}`).join(", ")}</td><td>${esc(lookName(look))}</td></tr>`).join("\n")}
</tbody>
</table></div>

<h2 id="occasion">Start with what the nails are for</h2>
<p>This narrows things down fastest, because it decides how loud the colour can be.</p>
<ul>
<li><strong>Work, an interview or every day:</strong> soft, clean shades like ballet pink, milky white, nude or rose. They look neat in any setting and don't clash with your clothes.</li>
<li><strong>A date, a party or a night out:</strong> a classic red, cherry or burgundy, or a dark base with one sparkly accent nail. The party glitter look in the try-on puts gold glitter on the ring fingers over navy.</li>
<li><strong>A holiday or a summer event:</strong> brights like coral, tangerine, hot pink or lime, which look best against a little sun.</li>
<li><strong>A wedding:</strong> as a guest, a soft pink, rose or a milky French is easy to match with any outfit. If you're the bride, the milky French and glazed donut looks are good starting points to show your nail tech.</li>
</ul>

<h2 id="season">Match the season</h2>
<p>Seasons are only a habit, not a rule, but they're a quick way to pick when you have no other idea.</p>
<ul>
<li><strong>Winter (right now):</strong> deep, rich shades like ${joinAnd(WHICH_WINTER.map((n) => n.toLowerCase()))}. The velvet cat eye and cherry mocha looks are one tap each.</li>
<li><strong>Spring:</strong> soft pastels like lilac, baby blue, sage and butter yellow.</li>
<li><strong>Summer:</strong> brights like coral, tangerine, hot pink and lime, or a clean milky white.</li>
<li><strong>Autumn:</strong> warm, earthy shades like brick, mocha, emerald and burgundy.</li>
</ul>

<h2 id="undertone">Let your undertone pick the version</h2>
<p>Once you know you want "a red" or "a pink", your skin's undertone helps pick which one. Look at the veins on your wrist in daylight: greenish usually means warm, blue or purple usually means cool, and a mix means neutral. Our guide to <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a> has more ways to check.</p>
<ul>
<li><strong>Warm undertone:</strong> golden and orange-based shades, like ${nailList("warm", 5)}.</li>
<li><strong>Cool undertone:</strong> blue-based shades, like ${nailList("cool", 5)}.</li>
<li><strong>Neutral undertone:</strong> most shades work, and these sit in the middle: ${nailList("neutral", 5)}.</li>
</ul>
<p>How light or deep your skin is matters too, mostly for nudes, where the aim is a shade close to your own skin. See the <a href="/blog/nail-colors-for-pale-skin/">best nail colors for pale skin</a> and the <a href="/blog/nail-colors-for-dark-skin/">best nail colors for dark skin</a>. The try-on reads both your undertone and depth from a photo of your hand and lists its picks at the top of the Colour tab.</p>

<h2 id="length">Think about length and shape</h2>
<ul>
<li><strong>Short nails:</strong> dark shades like burgundy, navy or black look sleek and neat when they're short. A nude close to your skin makes short nails look a little longer.</li>
<li><strong>Long nails:</strong> carry almost anything, including nail art like French tips, chrome or marble. Very bright or very dark shades look bolder the longer the nail.</li>
<li><strong>Shape:</strong> a soft almond or oval suits most colours. Sharp shapes like stiletto and coffin make bold shades look even bolder. See <a href="/blog/nail-shapes-for-your-hands/">which nail shape suits your hands</a>.</li>
</ul>

<h2 id="last">How long does it need to last?</h2>
<p>If you won't be back at the salon for a while, or you do your own nails, pick a shade that forgives chips and growth. Sheer and milky shades like ballet pink, strawberry milk and milky white hide small chips and the gap at the cuticle well. Dark shades and brights show every chip, so they look best when you can touch them up. A matte finish also shows wear faster than a gloss.</p>

<h2 id="safe">Shades that go with everything</h2>
<p>If the nails have to work with every outfit for the next two weeks, these are the safest picks from the palette:</p>
${shadeTable(WHICH_SAFE, "Why it goes with everything")}

<h2 id="try">Still stuck? Try your top three</h2>
<p>A shade in the bottle, or on someone else's hand online, can look very different on yours. The quickest way to decide is to see your shortlist on your own nails:</p>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> and add a photo of the back of your hand in soft daylight, or use the live camera.</li>
<li>Check the picks for your skin at the top of the <strong>Colour</strong> tab, and tap any shade from this guide.</li>
<li>Try a finish (gloss, matte, jelly, pearl, shimmer or metallic) and a shape, or start from a ready-made look.</li>
<li>Save your top three, compare them side by side on your hand, then keep the picture or send it to your nail tech.</li>
</ol>
<p>It's free, needs no sign-up, and runs in your browser, so your photo isn't uploaded anywhere. For nail art ideas, see <a href="/blog/try-nail-designs-on-your-hand/">how to try nail designs on your hand</a>.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> every shade and ready-made look named here is one of the options in the nail try-on, and the undertone lists use the same picks it shows under "Picks for your skin". The advice on occasions, seasons and length is our own, based on common salon advice, not rules.</p>`,
    cta: {
      h: "Pick your next shade on your own hand",
      p: "Upload a photo of your hand or use the live camera, try any shade, finish or shape, and compare your favourites. Free, no sign-up, and your photo never leaves your device.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "What color nails should I get if I can't decide?",
        a: "Pick a shade that works almost anywhere, like a milky white, a nude close to your skin, a soft ballet pink or a classic red. Or narrow it down by occasion and season, choose three, and compare them on a photo of your own hand in a nail try-on.",
      },
      {
        q: "What nail color goes with everything?",
        a: "Milky white, a nude close to your skin tone, ballet pink, classic red and black are the easiest shades to wear with any outfit. Nudes and milky shades are the most low-key; red and black make more of a statement but still go with most colours.",
      },
      {
        q: "What nail color should I get for winter?",
        a: "Deep, rich shades are the usual winter picks: burgundy, cherry mocha, plum, navy and emerald. A cat eye or shimmer finish over a dark shade also looks festive.",
      },
      {
        q: "What nail color lasts the longest without looking chipped?",
        a: "Sheer and milky shades like ballet pink, strawberry milk and milky white hide small chips and regrowth best. Dark shades and brights show chips sooner, and matte finishes show wear faster than gloss.",
      },
      {
        q: "How do I know which nail color suits my skin?",
        a: "Check your undertone: golden and orange-based shades usually suit warm skin, blue-based shades suit cool skin, and most shades suit neutral skin. The free nail try-on on lashtryon.com reads your undertone from a photo of your hand and suggests shades.",
      },
      {
        q: "Can I try nail colors on my own hand before my appointment?",
        a: "Yes. The free nail try-on on lashtryon.com shows any colour, finish, shape and nail art on a photo of your hand or on the live camera, and lets you save and compare looks to show your nail tech.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try colors on your hand"],
      ["/blog/nail-colors-for-skin-tone/", "Nail colors for your skin tone"],
      ["/blog/nail-shapes-for-your-hands/", "Nail shapes for your hands"],
      ["/blog/try-nail-designs-on-your-hand/", "How to try nail designs on your hand online"],
    ],
  },
  {
    slug: "squirrel-lash-map",
    published: "2026-12-31",
    updated: "2026-12-31",
    title: "Squirrel Lash Map: Lengths in mm, Squirrel vs Cat Eye, and Who It Suits",
    seoTitle: "Squirrel Lash Map in mm: Lengths, Curl and Squirrel vs Cat Eye",
    description:
      "A squirrel lash map in mm, point by point: why the peak sits where the iris ends, squirrel vs cat eye vs fox eye, which eye shapes it suits, and how to try it.",
    ogTitle: "Squirrel lash map: lengths in mm, squirrel vs cat eye, and who it suits",
    lead:
      "A squirrel set lifts the outer part of the eye without the long, swept corner of a cat eye. It all comes down to one point: the longest lashes sit where the iris ends, and the corner steps back down. Here's a squirrel lash map in millimetres, how it compares with a cat eye and a fox eye, which eye shapes it suits, and how to see it on your own eyes before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a squirrel lash map is short from the inner corner to the pupil, peaks where the iris ends, then drops at the outer corner. A good starting point, and the one the Squirrel style in <a href="/">Lash Try-On</a> uses, is <span class="code">${esc(style("squirrel").map.join("-"))} mm</span> in a ${esc(style("squirrel").curl)} curl, 0.15 mm classic lashes. It suits round, downturned and almond eyes well, and with an L or M curl it works on hooded eyes too.</p>`,
    toc: [
      ["what", "What makes a lash map a squirrel"],
      ["map", "A starting squirrel lash map in mm"],
      ["compare", "Squirrel vs cat eye vs fox eye"],
      ["shapes", "Which eye shapes suit a squirrel map"],
      ["types", "Classic, hybrid, volume and clusters"],
      ["try", "Try a squirrel map on your own eyes"],
      ["artist", "What to agree with your lash artist"],
    ],
    body: () => {
      const q = style("squirrel");
      const c = style("cat-eye");
      const f = style("fox-eye");
      const points = ["Inner corner", "Iris start", "Pupil", "Iris end", "Outer corner"];
      const notes = [
        "Short, so the inner corner stays light and comfortable",
        "Still short: the set stays soft across the inner half",
        "Starts to build towards the outer third",
        "Longest point: this is where the lift comes from",
        "Steps back down, so the corner lifts instead of pulling out",
      ];
      const peak = Math.max(...q.map);
      if (q.map.indexOf(peak) !== 3 || q.map[4] >= peak) throw new Error("Squirrel map no longer peaks at the iris end");
      return `
<h2 id="what">What makes a lash map a squirrel</h2>
<p>A lash map gives one length at each of five points along your eye: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. In a squirrel map the numbers stay short across the inner half, rise to their longest where the iris ends, then come down again at the very corner.</p>
<p>That drop at the end is the whole difference from a cat eye. The length still sits towards the outside, so the eye looks lifted and a little longer, but the corner itself stays shorter, so the set looks soft rather than winged. In the try-on, the Squirrel style also sweeps its lashes slightly outwards, less than Cat Eye does.</p>

<h2 id="map">A starting squirrel lash map in mm</h2>
<p>This is the map behind the Squirrel style in the try-on. Its spec card reads <span class="code">${esc(spec("squirrel"))}</span>.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Point on the eye</th><th scope="col">Length</th><th scope="col">Why</th></tr></thead>
<tbody>
${q.map.map((v, i) => `<tr><td><strong>${points[i]}</strong></td><td>${v} mm</td><td>${notes[i]}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>The peak of ${peak} mm where the iris ends, ${peak - q.map[4]} mm longer than the outer corner, is what makes it read as a squirrel. These are starting lengths, not rules. Your lash artist will fit them to the length and strength of your own lashes, and may move every number down by 1 mm if your natural lashes are short or fine.</p>
<p>Find the end of the iris with your eyes open and looking straight ahead. If the peak is placed with the eyes closed, it can land too close to the corner, and then the set looks like a cat eye instead.</p>

<h2 id="compare">Squirrel vs cat eye vs fox eye</h2>
<p>All three put the length towards the outside of the eye. They differ in where the longest lash sits and how long the corner is.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Style</th><th scope="col">What it looks like</th><th scope="col">Spec card</th></tr></thead>
<tbody>
<tr><td><strong>Squirrel</strong></td><td>${esc(q.blurb)}</td><td><span class="code">${esc(spec("squirrel"))}</span></td></tr>
<tr><td><strong>Cat Eye</strong></td><td>${esc(c.blurb)}</td><td><span class="code">${esc(spec("cat-eye"))}</span></td></tr>
<tr><td><strong>Fox Eye</strong></td><td>${esc(f.blurb)}</td><td><span class="code">${esc(spec("fox-eye"))}</span></td></tr>
</tbody>
</table></div>
<ul>
<li><strong>Squirrel</strong> peaks at ${peak} mm where the iris ends and drops to ${q.map[4]} mm at the corner. Lift without a wing: the softest of the three.</li>
<li><strong>Cat eye</strong> keeps building to ${c.map[4]} mm at the outer corner, so the eye looks longer, a bit like winged eyeliner. See our <a href="/blog/cat-eye-lash-map/">cat eye lash map</a>.</li>
<li><strong>Fox eye</strong> goes furthest, ${f.map[4]} mm at the corner with a strong outward sweep, for a sharp, snatched look.</li>
</ul>
<p>If you like the idea of a cat eye but worry it will look too dramatic, or it pulls your eye down, a squirrel map is usually the one to try first.</p>

<h2 id="shapes">Which eye shapes suit a squirrel map</h2>
<p>These match the starting points in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide:</p>
<ul>
<li><strong>Round eyes:</strong> one of the best picks. Length past the iris draws the eye outwards, so it looks longer, without a heavy corner. See the <a href="/lash-map-for-round-eyes/">lash map for round eyes</a>.</li>
<li><strong>Downturned eyes:</strong> a good choice, because the corner is shorter than the point before it, so the lashes lift the outer third instead of following the slope down. A CC or D curl helps. See the <a href="/lash-map-for-downturned-eyes/">lash map for downturned eyes</a>.</li>
<li><strong>Almond eyes:</strong> keeps the natural lift of an almond eye and adds a little length, softer than a cat eye. See the <a href="/lash-map-for-almond-eyes/">lash map for almond eyes</a>.</li>
<li><strong>Hooded eyes:</strong> works better than a full cat eye, because the longest lash sits before the corner, where the fold hides it less. Ask for an L or M curl so the lashes clear the fold. See the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>.</li>
<li><strong>Monolid eyes:</strong> the curl matters more than the map. With an L or M curl, a squirrel map adds lift at the outer third. See the <a href="/lash-map-for-monolid-eyes/">lash map for monolid eyes</a>.</li>
<li><strong>Upturned eyes:</strong> you already have lift at the corner, so a squirrel map can make it stronger. A natural or <a href="/blog/doll-eye-lash-map/">doll eye</a> map keeps it more balanced.</li>
</ul>
<p>Close-set eyes also tend to suit a squirrel or cat eye, because length towards the outside makes the eyes look further apart. Not sure which shape you have? When you add a selfie, Lash Try-On reads your eye shape and suggests styles to start with.</p>

<h2 id="types">Classic, hybrid, volume and clusters</h2>
<p>"Squirrel" describes where the length goes, not how many lashes are in each fan, so you can have it in any lash type:</p>
<ul>
<li><strong>Classic squirrel:</strong> one extension on each natural lash. This is how the Squirrel style starts in the try-on, at 0.15 mm.</li>
<li><strong>Volume squirrel:</strong> open the lash map editor on Squirrel and change the type to 3D or 5D. The try-on switches to a finer lash that's safe for that fan size, 0.10 mm for 3D and 0.07 mm for 5D, and keeps the same squirrel lengths.</li>
<li><strong>Hybrid squirrel:</strong> start from the Hybrid style, a mix of classic lashes and light 3D fans, and set the lengths to ${esc(q.map.join("-"))} mm in the lash map editor. Our <a href="/blog/hybrid-lash-map/">hybrid lash map</a> post explains the mix.</li>
<li><strong>DIY clusters:</strong> the same idea works with five clusters per eye. Keep the inner two short, put the longest cluster above the end of the iris, and use a shorter one at the corner. The try-on draws salon-style extensions rather than clusters, but the map itself carries over.</li>
</ul>
<p>For what 2D, 3D and 5D mean, see <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>.</p>

<h2 id="try">Try a squirrel map on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick Squirrel</strong> from the lash menu. The lengths are drawn along your own lash line.</li>
<li><strong>Compare it.</strong> Use <strong>See all styles</strong> to put Squirrel next to Cat Eye, Fox Eye and Natural on your eyes.</li>
<li><strong>Change the map.</strong> Open the lash map editor and make any of the five points longer or shorter, 1 mm at a time. Adding 1 mm to the outer corner moves it towards a cat eye; taking 1 mm off the peak makes it softer.</li>
<li><strong>Try another curl.</strong> Switch to CC or D for more lift at the outer third, or to L or M for hooded eyes and monolids. Our <a href="/blog/c-curl-vs-d-curl-lashes/">C curl vs D curl</a> guide explains the difference.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl and thickness printed underneath, ready to show your lash artist.</li>
</ol>

<h2 id="artist">What to agree with your lash artist</h2>
<p>A saved look gives your artist the exact map. Also tell them how much lift you want at the outer third, and whether you'd rather keep the corner soft or move a little towards a cat eye. If your natural lashes are short or fine, they may suggest a shorter peak so the set stays healthy.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Your squirrel set, in one note</h2>
<ul class="check">
<li>The lash map in mm, from your saved look</li>
<li>How bold: squirrel for soft lift, cat eye or fox eye for a longer corner</li>
<li>Lash type: classic, hybrid or volume</li>
<li>Curl and thickness from the spec card</li>
</ul>
</section>`;
    },
    cta: {
      h: "See a squirrel map on your selfie",
      p: `Try Squirrel, Cat Eye, Fox Eye and the other ${LASH_STYLES.length - 3} styles on your own eyes, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try squirrel lashes",
      style: "squirrel",
    },
    faqs: [
      {
        q: "What is a squirrel lash map?",
        a: `A squirrel lash map stays short across the inner half of the eye, peaks where the iris ends and drops again at the outer corner. That lifts the outer third without a long, winged corner. A common starting point is ${style("squirrel").map.join("-")} mm in a ${style("squirrel").curl} curl.`,
      },
      {
        q: "What lengths are used for squirrel lashes?",
        a: `Often around ${style("squirrel").map[0]} mm at the inner corner, ${style("squirrel").map[3]} mm where the iris ends and ${style("squirrel").map[4]} mm at the outer corner. Your lash artist will adjust the lengths to what your natural lashes can hold.`,
      },
      {
        q: "What's the difference between squirrel and cat eye lashes?",
        a: `Both put the length towards the outside. A cat eye keeps building to the corner, ${style("cat-eye").map.join("-")} mm, so the eye looks longer and winged. A squirrel peaks before the corner, ${style("squirrel").map.join("-")} mm, so you get lift with a softer, shorter corner.`,
      },
      {
        q: "Which eye shapes suit squirrel lashes?",
        a: "Round, downturned and almond eyes suit a squirrel map well, because it adds lift at the outer third without dragging the corner down. On hooded eyes and monolids, pair it with an L or M curl so the lashes clear the lid.",
      },
      {
        q: "Are squirrel lashes good for hooded eyes?",
        a: "Usually better than a cat eye, because the longest lash sits before the corner, where the fold hides it less. Ask for an L or M curl so the lashes lift clear of the fold.",
      },
      {
        q: "Can I try a squirrel lash map on my own eyes?",
        a: "Yes. Lash Try-On has a Squirrel style you can try on your own selfie for free, compare with Cat Eye and Fox Eye, change in millimetres and save for your lash artist.",
      },
    ],
    related: [
      ["/blog/cat-eye-lash-map/", "Cat eye lash map: lengths, curl and who it suits"],
      ["/lash-map-for-round-eyes/", "Lash map for round eyes"],
      ["/lash-map-for-downturned-eyes/", "Lash map for downturned eyes"],
      ["/lash-extension-styles/", `All ${LASH_STYLES.length} lash extension styles`],
    ],
  },
  {
    slug: "nail-colors-for-dark-skin",
    published: "2026-12-30",
    updated: "2026-12-30",
    title: "Best Nail Colors for Dark Skin: Brights, Deep Shades and Nudes",
    seoTitle: "Best Nail Colors for Dark and Brown Skin, by Undertone",
    description:
      "Best nail colors for dark and brown skin: brights, metallics, deep shades, the right red and nude for your undertone, and a free way to try them on your hand.",
    ogTitle: "Best nail colors for dark skin: brights, deep shades and nudes",
    lead:
      "Dark and brown skin can carry almost any nail colour, but some shades glow and others look a little flat. Bright, saturated shades and metallics tend to stand out, deep shades give a rich, tonal look, and the right nude is usually a brown, not a beige. Here's what usually works on brown and deep skin, how your undertone changes the picks, how to choose a red and a nude, and how to see each shade on a photo of your own hand first.",
    answer: `<p class="answer"><strong>The short answer:</strong> on dark and brown skin, brights, whites and metallics like ${joinAnd(DARK_BRIGHT.slice(0, 4).map(([n]) => n.toLowerCase()))} usually look best, because the contrast makes them glow. Deep shades like ${joinAnd(DARK_DEEP.slice(0, 3).map(([n]) => n.toLowerCase()))} look rich and polished. For a nude, pick a brown close to your own skin, like latte, mocha or espresso. Then let your undertone pick the details: golden and orange-based shades for warm skin, blue-based ones for cool skin. These are rules of thumb, not rules. The free <a href="/nails/">nail try-on</a> reads your skin from a photo of your hand and shows shades on your own nails.</p>`,
    toc: [
      ["why", "Why dark skin changes how polish looks"],
      ["bright", "Brights, whites and metallics"],
      ["deep", "Deep shades for a rich, tonal look"],
      ["undertone", "Brown and deep skin with warm, cool or neutral undertones"],
      ["red", "The best red for dark skin"],
      ["nude", "Nudes for brown and dark skin"],
      ["try", "Try the shades on your own hand"],
    ],
    body: () => `
<h2 id="why">Why dark skin changes how polish looks</h2>
<p>A nail colour always sits next to your skin, so how it looks depends on the contrast between the two. On brown and deep skin, light and bright shades stand out sharply, and dark shades sit close to the skin for a softer, tonal look. That's why a pale beige that looks neat on fair skin can look chalky on deep skin, and why a hot pink can look striking.</p>
<p>Depth (how light or deep your skin is) is only half of it. Dark skin can be warm, cool or neutral underneath, just like any other skin. If you haven't worked out your undertone yet, our guide to <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a> has three quick checks you can do with your hand.</p>

<h2 id="bright">Brights, whites and metallics</h2>
<p>Saturated colours are where deep skin shines. When the try-on reads your skin as deep, these are the extra picks it adds to your undertone's list, plus two more brights from the palette that work well:</p>
${shadeTable(DARK_BRIGHT, "Why it works on dark skin")}
<p>A gloss or jelly finish keeps brights looking juicy. Gold also works as one accent nail next to a deep shade; the party glitter look in the try-on (navy with gold glitter ring fingers) is one tap.</p>

<h2 id="deep">Deep shades for a rich, tonal look</h2>
<p>Dark shades don't give the high contrast they give on fair skin. Instead they look tonal and expensive, which is why they're a favourite for autumn and winter. These deep shades from the palette are good to try:</p>
${shadeTable(DARK_DEEP, "Why it works on dark skin")}
<p>A shimmer, metallic or cat eye finish helps a very dark shade show up against deep skin. The velvet cat eye look in the try-on puts a soft band of light over burgundy.</p>

<h2 id="undertone">Brown and deep skin with warm, cool or neutral undertones</h2>
<p>Undertone decides which version of a colour looks best. The try-on reads both from your photo, for example "warm undertone, deep", and its picks follow your undertone first. These are its picks for each one:</p>
<h3>Brown or deep skin with a warm undertone</h3>
<p>Skin with a golden, red-brown or copper glow, where gold jewellery usually looks best. Oranges, corals, warm browns and gold usually suit it.</p>
${nailTable("warm")}
<h3>Brown or deep skin with a cool undertone</h3>
<p>Skin with a blue, ashy or rosy cast, where silver often looks best. Blue-based pinks, purples, blues and silver usually suit it.</p>
${nailTable("cool")}
<h3>Brown or deep skin with a neutral undertone</h3>
<p>A mix of both, where gold and silver both look fine. Most shades on both lists work, and these sit in the middle:</p>
${nailTable("neutral")}

<h2 id="red">The best red for dark skin</h2>
<p>Red looks great on deep skin. Pick it by undertone:</p>
<ul>
<li>${swatch(shade("Brick").hex)}<strong>Warm undertone:</strong> an orange-based red like brick, or coral for a brighter, summery red.</li>
<li>${swatch(shade("Cherry").hex)}<strong>Cool undertone:</strong> a blue-based red like cherry, or berry for something deeper.</li>
<li>${swatch(shade("Classic red").hex)}<strong>Neutral undertone:</strong> a true classic red, which sits between the two.</li>
</ul>
<p>For a darker red, burgundy and cherry mocha both look rich on brown and deep skin. In the try-on, the classic red and cherry mocha looks are one tap each.</p>

<h2 id="nude">Nudes for brown and dark skin</h2>
<p>Most "nude" polish is made for light skin, which is why a beige nude can look grey or chalky on deep skin. A nude for brown skin is a brown: aim for a shade close to your skin, or one step lighter or deeper.</p>
<p>The try-on's nudes run from light to deep: ${NUDES.map((c) => `${swatch(c.hex)}${esc(c.name)}`).join(", ")}. On medium brown skin, start with ${esc(NUDES[2].name.toLowerCase())}; on deep skin, try ${esc(NUDES[3].name.toLowerCase())} and ${esc(NUDES[4].name.toLowerCase())}. If none is quite right, the try-on takes any custom colour, so you can match your own skin closely.</p>

<h2 id="try">Try the shades on your own hand</h2>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> and add a photo of the back of your hand in soft daylight, fingers a little apart, or use the live camera.</li>
<li>Open the <strong>Colour</strong> tab. Your picks sit at the top, under "Picks for your skin", with the undertone and depth it read.</li>
<li>Try one bright shade, one deep shade and one nude from this guide, and save each one.</li>
<li>Compare the saved looks side by side on your hand, then save the picture or send it to your nail tech.</li>
</ol>
<p>Dim or yellow indoor light can make deep skin read darker or warmer than it is, which changes both the skin reading and how shades look. Daylight near a window gives the most honest preview. It all runs in your browser, so your photo isn't uploaded anywhere.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> every shade named here is one of the colours in the nail try-on, and the undertone tables and bright shades use the same picks it shows under "Picks for your skin". The other shade choices for dark skin are our own suggestions based on common salon advice, not rules, and light can change how any colour looks on your hand.</p>`,
    cta: {
      h: "See these shades on your own nails",
      p: "Upload a photo of your hand or use the live camera. Free, no sign-up, and your photo never leaves your device.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "What nail color looks best on dark skin?",
        a: "Saturated brights like hot pink, cobalt, tangerine and gold, and a soft milky white usually stand out most on dark skin. Deep shades like burgundy, plum and emerald give a rich, tonal look. Choose the exact shade by undertone: golden or orange-based for warm skin, blue-based for cool skin.",
      },
      {
        q: "What nail colors look good on brown skin?",
        a: "Brown skin suits most bright shades, gold, coral and orange-reds if it is warm, and berry, cobalt and purple if it is cool. Brown nudes like latte and mocha make an easy everyday choice.",
      },
      {
        q: "What color red looks best on dark skin?",
        a: "An orange-based red like brick suits a warm undertone, a blue-based red like cherry suits a cool undertone, and a true classic red suits a neutral undertone. Burgundy and cherry mocha are deeper reds that work on most dark skin.",
      },
      {
        q: "What is the best nude nail color for dark skin?",
        a: "A brown close to your own skin, or one step lighter or deeper. Beige nudes made for light skin can look grey on deep skin, so try latte, mocha or espresso instead, or match your skin with a custom colour.",
      },
      {
        q: "How can I see which nail colors suit my dark skin?",
        a: "Use the free nail try-on on lashtryon.com. It reads your undertone and skin depth from a photo of your hand, suggests shades, and shows any colour on your own nails so you can compare them side by side.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try colors on your hand"],
      ["/blog/nail-colors-for-skin-tone/", "Nail colors for your skin tone"],
      ["/blog/nail-colors-for-pale-skin/", "Best nail colors for pale skin"],
      ["/blog/try-nail-designs-on-your-hand/", "How to try nail designs on your hand online"],
    ],
  },
  {
    slug: "c-curl-vs-d-curl-lashes",
    published: "2026-12-29",
    updated: "2026-12-29",
    title: "C Curl vs D Curl Lashes: The Difference, Side by Side, and Which to Choose",
    seoTitle: "C Curl vs D Curl Lashes: Difference and Which to Choose",
    description:
      "C curl vs D curl lash extensions: how much each one lifts, why D looks shorter, which suits your eye shape, natural lashes and glasses, and where CC, L and M fit.",
    ogTitle: "C curl vs D curl lashes: the difference and which to choose",
    lead:
      "C and D are the two curls most people choose between when they book lash extensions. The letters describe how far the lash bends from its base to its tip. Here's what that looks like, how it changes the length you see, which one suits your eyes, and how to try both on your own selfie before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a C curl is an even, natural-looking curve, about ${CURLS.C.angle}° from base to tip in <a href="/">Lash Try-On</a>. A D curl bends further, about ${CURLS.D.angle}°, so it lifts the lashes higher and makes the eye look more open, but the same length looks a little shorter. Choose C for an everyday, natural look and on round or almond eyes. Choose D, or CC in between, for more lift, on downturned eyes or if your own lashes are straight. For hooded eyes and monolids, an L or M curl usually works better than either.</p>`,
    toc: [
      ["what", "What C and D actually mean"],
      ["side", "C curl vs D curl, side by side"],
      ["length", "Why a D curl looks shorter"],
      ["choose", "Which curl suits you"],
      ["others", "Where CC, J, B, L and M fit"],
      ["mix", "Mixing C and D in one set"],
      ["try", "Try C and D on your own eyes"],
    ],
    body: () => {
      const ids = Object.keys(CURLS);
      const usedBy = (id) => LASH_STYLES.filter((s) => s.curl === id).map((s) => s.name);
      const c = curlShape("C");
      const d = curlShape("D");
      return `
<h2 id="what">What C and D actually mean</h2>
<p>Lash suppliers name their curls with letters, roughly by how much the lash bends: J is the straightest, then B, C, CC and D. L and M are a different shape, with a flat base and then a lift. The letter only tells you the curl. Length, thickness and lash type are chosen separately, so a C curl can be a short classic lash or a long volume fan.</p>
<p>Brands don't all bend their lashes the same way, so one brand's D can be close to another's CC. The angles below are the ones the try-on uses to draw each curl. They follow common supplier charts, and they're a fair guide to how the curls compare, but ask your lash artist which brand they use if you want to match a look exactly.</p>

<h2 id="side">C curl vs D curl, side by side</h2>
<p>Here's the same 11 mm lash in each curl, seen from the side, drawn with the same curve maths the try-on uses on your photo.</p>
<div class="maps">${curlFigure("C")}${curlFigure("D")}</div>
<div class="table-scroll"><table>
<thead><tr><th scope="col"></th><th scope="col">C curl</th><th scope="col">D curl</th></tr></thead>
<tbody>
<tr><td><strong>Shape</strong></td><td>${esc(CURLS.C.note)}</td><td>${esc(CURLS.D.note)}</td></tr>
<tr><td><strong>Bend, base to tip</strong></td><td>About ${CURLS.C.angle}°</td><td>About ${CURLS.D.angle}°</td></tr>
<tr><td><strong>Looks</strong></td><td>Natural, like well-curled mascara lashes</td><td>Lifted and wide awake, more dramatic</td></tr>
<tr><td><strong>Best for</strong></td><td>Everyday sets, round and almond eyes, lashes with some natural curl</td><td>Downturned eyes, straight natural lashes, volume and dramatic sets</td></tr>
<tr><td><strong>Go easy if</strong></td><td>Your lashes point down or your lids are hooded: C can look straight</td><td>Your eyes are round or your lashes already curl a lot: D can look too wide</td></tr>
<tr><td><strong>Styles in the try-on</strong></td><td>${esc(joinAnd(usedBy("C")))}</td><td>${esc(joinAnd(usedBy("D")))}</td></tr>
</tbody>
</table></div>

<h2 id="length">Why a D curl looks shorter</h2>
<p>The more a lash bends, the more of its length goes up instead of out. In the try-on's drawing, an 11 mm C curl reaches about ${c.reach} mm out from the lash line and lifts about ${c.lift} mm. The same 11 mm in a D curl reaches about ${d.reach} mm and lifts about ${d.lift} mm. From the front the lashes look lifted. From the side they look a little shorter.</p>
<p>That's why many lash artists go up about half a millimetre to a millimetre when a client moves from C to D and wants the same length. Your artist will decide that from your natural lashes, because a longer lash is also a heavier one.</p>

<h2 id="choose">Which curl suits you</h2>
<p>These match the curls in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide:</p>
<ul>
<li><strong>Almond eyes:</strong> C or CC. Almond eyes suit most maps, so the curl is about how much lift you like. See the <a href="/lash-map-for-almond-eyes/">lash map for almond eyes</a>.</li>
<li><strong>Round eyes:</strong> usually C. A D curl points the lashes up where the eye is already tall and can make round eyes look rounder. See the <a href="/lash-map-for-round-eyes/">lash map for round eyes</a>.</li>
<li><strong>Downturned eyes:</strong> CC or D. The extra lift in the middle helps the eye look less tired. See the <a href="/lash-map-for-downturned-eyes/">lash map for downturned eyes</a>.</li>
<li><strong>Upturned eyes:</strong> C or CC, because the eye already has its own lift.</li>
<li><strong>Hooded eyes:</strong> neither C nor D is the best start. A C curl begins bending at once and often hides under the fold. An L or M curl carries the lash out from under the fold first. If your lid is only partly hooded, CC or D may be enough. See the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>.</li>
<li><strong>Monolid eyes:</strong> L or M usually lift best, because the lashes often grow straight or slightly down. See the <a href="/lash-map-for-monolid-eyes/">lash map for monolid eyes</a>.</li>
</ul>
<p>Your natural lashes matter too:</p>
<ul>
<li><strong>Straight lashes:</strong> a D curl gives the lift they don't have on their own. A C curl can look flat on them.</li>
<li><strong>Lashes that already curl:</strong> a C curl usually looks most natural. A D curl on top of a strong natural curl can look very wide.</li>
<li><strong>You wear glasses:</strong> a stronger curl keeps long lashes from touching the lenses, so D is often the more comfortable pick.</li>
<li><strong>Retention:</strong> the extension holds on along its flat base. A strongly curled lash has less straight base to hold on with, so on very straight natural lashes some artists pick CC over D to balance lift and how long the set lasts.</li>
</ul>

<h2 id="others">Where CC, J, B, L and M fit</h2>
<p>The try-on has all ${ids.length} curls in the lash map editor. Here's what each one does:</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Curl</th><th scope="col">Bend</th><th scope="col">What it looks like</th></tr></thead>
<tbody>
${ids.map((id) => `<tr><td><strong>${esc(CURLS[id].label)}</strong></td><td>About ${CURLS[id].angle}°</td><td>${esc(CURLS[id].note)}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p><strong>CC</strong> is the in-between curl for anyone stuck choosing between C and D: more lift than C without the full drama of D. The try-on's ${esc(joinAnd(usedBy("CC")))} styles use it. <strong>J and B</strong> are for a barely-there look, close to your own lashes. <strong>L and M</strong> look different from the side: a flat base, then the lift, which is why they work on hooded eyes and monolids.</p>

<h2 id="mix">Mixing C and D in one set</h2>
<p>Lash artists often mix curls in one set. A common way is C at the inner corner, where a strong curl can poke or look odd, and D across the middle and outer part of the eye for lift. In a <a href="/blog/doll-eye-lash-map/">doll eye</a>, the stronger curl sits over the pupil to make the eye look rounder. In a <a href="/blog/cat-eye-lash-map/">cat eye</a>, a softer curl at the outer corner keeps the wing swept out instead of pointing up.</p>
<p>The try-on draws one curl for the whole set, so use it to pick the main curl, then ask your artist about a mix.</p>

<h2 id="try">Try C and D on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick a style</strong> from the lash menu, for example Natural, which starts in a C curl.</li>
<li><strong>Open the lash map editor</strong> and tap <strong>C</strong>, then <strong>D</strong>. The lashes on your photo redraw in the new curl, and the editor shows the curl's angle and what it does.</li>
<li><strong>Try CC, L or M</strong> if neither looks right, especially if your lids are hooded.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl and thickness printed underneath, ready to show your lash artist.</li>
</ol>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Before you book</h2>
<ul class="check">
<li>The curl you liked on your selfie: C, CC, D, L or M</li>
<li>The lash map in mm, from your saved look</li>
<li>Whether your lashes are straight or already curl</li>
<li>If you wear glasses, say so: it can change the curl and length</li>
</ul>
</section>`;
    },
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> the curl angles, notes and drawings come from the try-on's own code, so what you read matches what it draws on your photo. Curl names follow common lash supplier charts, but brands bend their lashes slightly differently. The advice on which curl suits which eye is common salon guidance, not a rule.</p>`,
    cta: {
      h: "See C and D curls on your selfie",
      p: `Switch between all ${Object.keys(CURLS).length} curls on your own eyes, with ${LASH_STYLES.length} lash styles and lengths in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try lash curls on my selfie",
    },
    faqs: [
      {
        q: "What is the difference between C curl and D curl lashes?",
        a: `A C curl is an even, natural curve, about ${CURLS.C.angle}° from base to tip. A D curl bends further, about ${CURLS.D.angle}°, so it lifts the lashes higher and looks more dramatic. The same length looks a little shorter in a D curl because more of it goes up.`,
      },
      {
        q: "Is C or D curl more natural?",
        a: "C curl. It looks like well-curled natural lashes, which is why it's the most popular curl for everyday sets. J and B are even softer.",
      },
      {
        q: "Does a D curl make lashes look shorter?",
        a: "A little, from the side. A D curl turns more of the lash upwards, so it reaches less far out than a C curl of the same length. Many artists add about half a millimetre to a millimetre when switching from C to D.",
      },
      {
        q: "Which curl is best for hooded eyes?",
        a: "Usually L or M, not C or D. Their flat base carries the lash out from under the fold before it lifts. If your lid is only partly hooded, CC or D may give enough lift.",
      },
      {
        q: "What is a CC curl?",
        a: `CC sits between C and D, about ${CURLS.CC.angle}°. It gives more lift than C without the full curl of D, and it's a good pick if you can't decide between the two.`,
      },
      {
        q: "Can I try C and D curls on my own eyes?",
        a: `Yes. Lash Try-On lets you switch between all ${Object.keys(CURLS).length} curls on your own selfie for free, along with the lengths in millimetres, and save the look for your lash artist.`,
      },
    ],
    related: [
      ["/lash-map-guide/", "Lash maps by eye shape, with the curl to ask for"],
      ["/lash-map-for-hooded-eyes/", "Lash map for hooded eyes: the L and M curls"],
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume lashes"],
      ["/lash-extension-styles/", `All ${LASH_STYLES.length} lash extension styles`],
    ],
  },
  {
    slug: "nail-colors-for-pale-skin",
    published: "2026-12-28",
    updated: "2026-12-28",
    title: "Best Nail Colors for Pale Skin: Soft, Deep and Red Picks",
    seoTitle: "Best Nail Colors for Pale and Fair Skin, by Undertone",
    description:
      "Best nail colors for pale and fair skin: soft pinks, deep shades, the right red and nude for your undertone, and a free way to try them on your hand.",
    ogTitle: "Best nail colors for pale skin: soft, deep and red picks",
    lead:
      "Pale skin makes some shades look clean and bright and others look flat. Very pale nudes and yellow-heavy shades can blend into fair skin, while soft pinks and deep, rich colours tend to stand out well. Here's what usually works on pale and fair skin, how your undertone changes the picks, how to choose a red and a nude, and how to see each shade on a photo of your own hand first.",
    answer: `<p class="answer"><strong>The short answer:</strong> on pale skin, two kinds of shade usually look best. Soft, milky shades like ${joinAnd(PALE_SOFT.slice(0, 4).map(([n]) => n.toLowerCase()))} look clean without disappearing. Deep shades like ${joinAnd(PALE_DEEP.slice(0, 4).map(([n]) => n.toLowerCase()))} give a strong contrast that fair skin shows off well. Then let your undertone pick the details: blue-based shades for cool, pink skin and golden or orange-based ones for warm skin. These are rules of thumb, not rules. The free <a href="/nails/">nail try-on</a> reads your skin from a photo of your hand and shows shades on your own nails.</p>`,
    toc: [
      ["why", "Why pale skin changes how polish looks"],
      ["soft", "Soft shades that suit pale skin"],
      ["deep", "Deep shades for contrast"],
      ["undertone", "Pale skin with warm, cool or neutral undertones"],
      ["red", "The best red for pale skin"],
      ["nude", "Nudes for pale skin"],
      ["try", "Try the shades on your own hand"],
    ],
    body: () => `
<h2 id="why">Why pale skin changes how polish looks</h2>
<p>A nail colour always sits next to your skin, so how it looks depends on the contrast between the two. Fair skin is light, so deep shades stand out sharply and pale shades sit close to it. That's why the same beige can look polished on one hand and flat on another, and why a burgundy can look very bold on fair skin.</p>
<p>Depth (how light or deep your skin is) is only half of it. Pale skin can still be warm, cool or neutral underneath. If you haven't worked out your undertone yet, our guide to <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a> has three quick checks you can do with your hand.</p>

<h2 id="soft">Soft shades that suit pale skin</h2>
<p>Sheer and milky shades are the easiest everyday colours on fair skin. They give a clean, finished look and don't fight with redness or veins on the hand. These are the soft shades in the try-on's palette that work well:</p>
${shadeTable(PALE_SOFT)}
<p>For a finish, a jelly or pearl finish suits these shades well, because a little shine keeps them from looking chalky. Two popular looks in the try-on are built on them: strawberry milk (a jelly pink) and glazed donut (milky white with a pearl chrome).</p>

<h2 id="deep">Deep shades for contrast</h2>
<p>If you like a bolder manicure, pale skin is a good canvas for dark colours. The contrast makes the shape of each nail stand out, so neat, even nails matter more. These deep shades from the palette are good to try:</p>
${shadeTable(PALE_DEEP)}
<p>Very dark shades show chips and regrowth more on fair skin, so a short length and an oval, round or squoval shape are an easy place to start. Our guide to <a href="/blog/nail-shapes-for-your-hands/">nail shapes for your hands</a> helps with the shape.</p>

<h2 id="undertone">Pale skin with warm, cool or neutral undertones</h2>
<p>Within pale skin, undertone decides which version of a colour looks best. The try-on reads both from your photo, for example "cool undertone, fair", and its picks follow your undertone. These are its picks for each one:</p>
<h3>Fair skin with a cool undertone</h3>
<p>Pink, rosy or bluish fair skin, often skin that burns easily. Blue-based pinks, purples and blues usually suit it, and silver before gold.</p>
${nailTable("cool")}
<h3>Fair skin with a warm undertone</h3>
<p>Fair skin with a golden or peachy cast, sometimes with freckles. Corals, peach and warm browns usually suit it, and gold before silver. Very yellow shades can make fair warm skin look sallow, so try butter yellow on a single nail first.</p>
${nailTable("warm")}
<h3>Fair skin with a neutral undertone</h3>
<p>A mix of both, where gold and silver both look fine. Most shades on both lists work, and these sit in the middle:</p>
${nailTable("neutral")}

<h2 id="red">The best red for pale skin</h2>
<p>Red is a classic on fair skin because the contrast is so strong. Pick the red by undertone:</p>
<ul>
<li>${swatch(shade("Cherry").hex)}<strong>Cool undertone:</strong> a blue-based red like cherry, or berry for something deeper.</li>
<li>${swatch(shade("Brick").hex)}<strong>Warm undertone:</strong> an orange-based red like brick, or coral for a brighter, summery red.</li>
<li>${swatch(shade("Classic red").hex)}<strong>Neutral undertone:</strong> a true classic red, which sits between the two.</li>
</ul>
<p>For a softer red that still reads as red, burgundy and cherry mocha both work on most fair skin. In the try-on, the classic red and cherry mocha looks are one tap each.</p>

<h2 id="nude">Nudes for pale skin</h2>
<p>Nudes are where pale skin needs the most care. A nude that matches fair skin exactly can make nails seem to disappear, and a nude with too much yellow can make the hand look tired. Many people find a nude that is a little pinker or peachier than their skin looks better than an exact match.</p>
<p>The try-on's two lightest nudes are ${swatch(NUDES[0].hex)}${esc(NUDES[0].name)} and ${swatch(NUDES[1].hex)}${esc(NUDES[1].name)}. On fair skin, also try ballet pink and milky white as nudes: they give the same clean look with a little more contrast. If none is quite right, the try-on takes any custom colour.</p>

<h2 id="try">Try the shades on your own hand</h2>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> and add a photo of the back of your hand in soft daylight, fingers a little apart, or use the live camera.</li>
<li>Open the <strong>Colour</strong> tab. Your picks sit at the top, under "Picks for your skin", with the undertone and depth it read.</li>
<li>Try one soft shade and one deep shade from this guide, each in two finishes, and save all four.</li>
<li>Compare the saved looks side by side on your hand, then save the picture or send it to your nail tech.</li>
</ol>
<p>Indoor yellow light makes fair skin look warmer than it is, and that changes both the skin reading and how shades look. Daylight near a window gives the most honest preview. It all runs in your browser, so your photo isn't uploaded anywhere.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> every shade named here is one of the colours in the nail try-on, and the undertone tables use the same picks it shows under "Picks for your skin". The soft and deep shade choices for pale skin are our own suggestions based on common salon advice, not rules, and light can change how any colour looks on your hand.</p>`,
    cta: {
      h: "See these shades on your own nails",
      p: "Upload a photo of your hand or use the live camera. Free, no sign-up, and your photo never leaves your device.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "What nail color looks best on pale skin?",
        a: "Soft, milky shades like ballet pink, strawberry milk and milky white, and deep shades like burgundy, navy and plum usually look best on pale skin. Choose the exact shade by undertone: blue-based for cool skin, golden or orange-based for warm skin.",
      },
      {
        q: "What color red looks best on fair skin?",
        a: "A blue-based red like cherry suits fair skin with a cool undertone, an orange-based red like brick suits a warm undertone, and a true classic red suits a neutral undertone. Burgundy is a softer red that works on most fair skin.",
      },
      {
        q: "Do nude nails suit pale skin?",
        a: "Yes, but an exact skin-colour match can make nails look like they disappear. A nude that is slightly pinker or peachier than your skin, or a milky white, usually looks cleaner on fair skin.",
      },
      {
        q: "Are dark nail colors good for pale skin?",
        a: "Yes. Deep shades like burgundy, navy, plum, emerald and black give a strong contrast on pale skin. They show chips more, so short, neat nails are an easy way to start.",
      },
      {
        q: "How can I see which nail colors suit my pale skin?",
        a: "Use the free nail try-on on lashtryon.com. It reads your undertone and skin depth from a photo of your hand, suggests shades, and shows any colour on your own nails so you can compare them side by side.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try colors on your hand"],
      ["/blog/nail-colors-for-skin-tone/", "Nail colors for your skin tone"],
      ["/blog/nail-shapes-for-your-hands/", "Nail shapes for your hands: which shape suits you"],
      ["/blog/try-nail-designs-on-your-hand/", "How to try nail designs on your hand online"],
    ],
  },
  {
    slug: "doll-eye-lash-map",
    published: "2026-12-28",
    updated: "2026-12-28",
    title: "Doll Eye Lash Map: Lengths in mm, Open Eye Version and Who It Suits",
    seoTitle: "Doll Eye Lash Map in mm: Lengths, Curl and Open Eye Version",
    description:
      "A doll eye lash map in mm, point by point: why the longest lash sits over the pupil, the softer open eye map, doll eye vs cat eye, and which eye shapes it suits.",
    ogTitle: "Doll eye lash map: lengths in mm, open eye version and who it suits",
    lead:
      "A doll eye set makes the eye look rounder and more awake, and it all comes down to where the longest lashes sit: right over the pupil. Here's a doll eye lash map in millimetres, the softer open eye map, how it compares with a cat eye, which eye shapes it suits, and how to see it on your own eyes before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a doll eye lash map is longest at the pupil and shorter towards both corners. A good starting point, and the one the Doll Eye style in <a href="/">Lash Try-On</a> uses, is <span class="code">${esc(style("doll-eye").map.join("-"))} mm</span> in a ${esc(style("doll-eye").curl)} curl, 0.15 mm classic lashes. For a softer, more everyday version, the open eye map is <span class="code">${esc(style("open-eye").map.join("-"))} mm</span> in a C curl. Both suit downturned eyes well, and with an L or M curl they work on hooded eyes and monolids too.</p>`,
    toc: [
      ["what", "What makes a lash map a doll eye"],
      ["map", "A starting doll eye lash map in mm"],
      ["open", "Doll eye vs open eye"],
      ["cat", "Doll eye or cat eye?"],
      ["shapes", "Which eye shapes suit a doll eye"],
      ["types", "Classic, hybrid, volume and clusters"],
      ["try", "Try a doll eye map on your own eyes"],
      ["artist", "What to agree with your lash artist"],
    ],
    body: () => {
      const d = style("doll-eye");
      const o = style("open-eye");
      const points = ["Inner corner", "Iris start", "Pupil", "Iris end", "Outer corner"];
      const notes = [
        "Short, so the inner corner stays light and comfortable",
        "Starts to build towards the centre",
        "Longest point: this height is what makes the eye look round and open",
        "Steps back down, so the length stays in the middle",
        "Shorter again, so nothing pulls the eye outwards or down",
      ];
      const peak = Math.max(...d.map);
      return `
<h2 id="what">What makes a lash map a doll eye</h2>
<p>A lash map gives one length at each of five points along your eye: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. In a doll eye map the numbers rise to the pupil and then fall again, so the longest lashes sit in the middle of the eye.</p>
<p>Length in the middle adds height where the eye is already tallest. That's what gives the wide, round, wide-awake look people call doll eyes. In the try-on, the Doll Eye style also tips its lashes very slightly towards the inner side, so they stand up over the centre instead of sweeping out.</p>

<h2 id="map">A starting doll eye lash map in mm</h2>
<p>This is the map behind the Doll Eye style in the try-on. Its spec card reads <span class="code">${esc(spec("doll-eye"))}</span>.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Point on the eye</th><th scope="col">Length</th><th scope="col">Why</th></tr></thead>
<tbody>
${d.map.map((v, i) => `<tr><td><strong>${points[i]}</strong></td><td>${v} mm</td><td>${notes[i]}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>The clear peak of ${peak} mm at the pupil, 2 mm longer than the points on either side, is what makes it read as a doll eye. The ${esc(d.curl)} curl, a little stronger than C, lifts the centre lashes so the eye looks more open from the front. These are starting lengths, not rules. Your lash artist will fit them to the length and strength of your own lashes.</p>
<p>Find the pupil with your eyes open and looking straight ahead. If the peak is placed with the eyes closed, it often lands too far in or out, and the set looks lopsided once you open your eyes.</p>

<h2 id="open">Doll eye vs open eye</h2>
<p>An open eye map follows the same idea, longest in the middle, but every step is gentler. It's the version to choose if a full doll eye feels too dramatic for every day.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Style</th><th scope="col">What it looks like</th><th scope="col">Spec card</th></tr></thead>
<tbody>
<tr><td><strong>Doll Eye</strong></td><td>${esc(d.blurb)}</td><td><span class="code">${esc(spec("doll-eye"))}</span></td></tr>
<tr><td><strong>Open Eye</strong></td><td>${esc(o.blurb)}</td><td><span class="code">${esc(spec("open-eye"))}</span></td></tr>
<tr><td><strong>Natural</strong></td><td>${esc(style("natural").blurb)}</td><td><span class="code">${esc(spec("natural"))}</span></td></tr>
</tbody>
</table></div>
<ul>
<li><strong>Open eye</strong> peaks at ${Math.max(...o.map)} mm instead of ${peak} mm, starts at ${o.map[0]} mm at the inner corner, and drops to ${o.map[4]} mm at the outer corner. It uses a C curl, so the lift is softer.</li>
<li><strong>Doll eye</strong> has the taller peak and the stronger ${esc(d.curl)} curl, so the round, wide-eyed effect is easier to see, especially in photos.</li>
<li><strong>Natural</strong> is longest where the iris ends rather than at the pupil, so it barely changes the shape of the eye. It's a good comparison if you want to see how much a doll eye is doing.</li>
</ul>

<h2 id="cat">Doll eye or cat eye?</h2>
<p>These two are opposites. A doll eye puts the length in the middle, so the eye looks rounder and taller. A <a href="/blog/cat-eye-lash-map/">cat eye</a> puts it at the outer corner, ${esc(style("cat-eye").map.join("-"))} mm, so the eye looks longer and lifted at the side, a bit like winged eyeliner.</p>
<ul>
<li><strong>Choose a doll eye</strong> if your eyes turn down at the outer corner, if you have hooded lids, or if you simply want a brighter, more open look.</li>
<li><strong>Choose a cat eye</strong> if your eyes are round and you'd like them to look longer, or if you love a flicked, lifted corner.</li>
<li><strong>Not sure?</strong> Try both on the same selfie. The difference is easy to see side by side, and it often settles the question in a few seconds.</li>
</ul>

<h2 id="shapes">Which eye shapes suit a doll eye</h2>
<p>These match the starting points in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide:</p>
<ul>
<li><strong>Downturned eyes:</strong> one of the best picks. Length in the middle lifts the eye, and the short outer corner doesn't drag it further down. See the <a href="/lash-map-for-downturned-eyes/">lash map for downturned eyes</a>.</li>
<li><strong>Hooded eyes:</strong> a good choice, because the longest lashes sit in the centre, where the fold of the lid hides them least. Ask for an L or M curl so they clear the fold. The open eye map is the safest place to start. See the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>.</li>
<li><strong>Monolid eyes:</strong> the curl matters more than the map. With an L or M curl, a doll eye gives the most lift at the centre. With a C curl, the lashes can look straight or point down. See the <a href="/lash-map-for-monolid-eyes/">lash map for monolid eyes</a>.</li>
<li><strong>Upturned eyes:</strong> a doll eye balances the natural lift at the outer corner with height in the middle.</li>
<li><strong>Almond eyes:</strong> it works, it just changes the look. A doll eye makes almond eyes rounder and more open, while a cat eye stretches them. See the <a href="/lash-map-for-almond-eyes/">lash map for almond eyes</a>.</li>
<li><strong>Round eyes:</strong> go carefully. Adding height where the eye is already tallest can look surprised rather than lifted. If you love the doll look, drop the pupil by 1 mm and ask for a C curl, or try a squirrel or cat eye map instead. See the <a href="/lash-map-for-round-eyes/">lash map for round eyes</a>.</li>
</ul>
<p>Wide-set eyes also tend to suit a doll or open eye, because the length pulls attention to the centre. For close-set eyes, a map with more length towards the outer corner usually balances them better. Not sure which shape you have? When you add a selfie, Lash Try-On reads your eye shape and suggests styles to start with.</p>

<h2 id="types">Classic, hybrid, volume and clusters</h2>
<p>"Doll eye" describes where the length goes, not how many lashes are in each fan, so you can have it in any lash type:</p>
<ul>
<li><strong>Classic doll eye:</strong> one extension on each natural lash. This is how the Doll Eye style starts in the try-on, at 0.15 mm.</li>
<li><strong>Volume doll eye:</strong> open the lash map editor on Doll Eye and change the type to 3D or 5D. The try-on switches to a finer lash that's safe for that fan size, 0.10 mm for 3D and 0.07 mm for 5D, and keeps the same doll eye lengths.</li>
<li><strong>Hybrid doll eye:</strong> start from the Hybrid style, a mix of classic lashes and light 3D fans, and set the lengths to ${esc(d.map.join("-"))} mm in the lash map editor. Our <a href="/blog/hybrid-lash-map/">hybrid lash map</a> post explains the mix.</li>
<li><strong>DIY clusters:</strong> the same idea works with five clusters per eye. Put the longest cluster above the pupil, step down on both sides, and use the nearest lengths in your kit. The try-on draws salon-style extensions rather than clusters, but the map itself carries over.</li>
</ul>
<p>For what 2D, 3D and 5D mean, see <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>.</p>

<h2 id="try">Try a doll eye map on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick Doll Eye</strong> from the lash menu. The lengths are drawn along your own lash line.</li>
<li><strong>Compare it.</strong> Use <strong>See all styles</strong> to put Doll Eye next to Open Eye, Natural and Cat Eye on your eyes.</li>
<li><strong>Change the map.</strong> Open the lash map editor and make any of the five points longer or shorter, 1 mm at a time. Taking 1 mm off the pupil gives a softer doll eye.</li>
<li><strong>Try another curl.</strong> Switch to D for even more lift, back to C for a softer look, or to L or M for hooded eyes and monolids. Our <a href="/blog/c-curl-vs-d-curl-lashes/">C curl vs D curl</a> guide explains the difference.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl and thickness printed underneath, ready to show your lash artist.</li>
</ol>

<h2 id="artist">What to agree with your lash artist</h2>
<p>A saved look gives your artist the exact map. Also tell them how round you want the eye to look, and whether you'd like a full doll eye or the softer open eye. If your natural lashes are short or fine, they may suggest a shorter peak so the set stays healthy.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Your doll eye set, in one note</h2>
<ul class="check">
<li>The lash map in mm, from your saved look</li>
<li>How bold: open eye for soft, doll eye for a rounder look</li>
<li>Lash type: classic, hybrid or volume</li>
<li>Curl and thickness from the spec card</li>
</ul>
</section>`;
    },
    cta: {
      h: "See a doll eye on your selfie",
      p: `Try Doll Eye, Open Eye and the other ${LASH_STYLES.length - 2} styles on your own eyes, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try doll eye lashes",
      style: "doll-eye",
    },
    faqs: [
      {
        q: "What is a doll eye lash map?",
        a: `A doll eye lash map is longest at the pupil and shorter towards both corners, so the eye looks rounder and more open. A common starting point is ${style("doll-eye").map.join("-")} mm in a ${style("doll-eye").curl} curl.`,
      },
      {
        q: "What lengths are used for doll eye lashes?",
        a: `Often around ${style("doll-eye").map[0]} mm at the inner corner, ${style("doll-eye").map[2]} mm at the pupil and ${style("doll-eye").map[4]} mm at the outer corner. Your lash artist will adjust the lengths to what your natural lashes can hold.`,
      },
      {
        q: "What's the difference between doll eye and open eye lashes?",
        a: `Both are longest in the middle. An open eye map is gentler: ${style("open-eye").map.join("-")} mm in a C curl, against ${style("doll-eye").map.join("-")} mm in a ${style("doll-eye").curl} curl for a doll eye. Open eye suits everyday wear; doll eye gives a rounder, more dramatic look.`,
      },
      {
        q: "Should I get doll eye or cat eye lashes?",
        a: "A doll eye puts the length in the middle and makes the eye look rounder. A cat eye puts it at the outer corner and makes the eye look longer. Doll eye usually suits downturned and hooded eyes better; cat eye suits round eyes that you'd like to look longer.",
      },
      {
        q: "Is a doll eye good for hooded eyes?",
        a: "Usually yes, because the longest lashes sit in the centre, where the fold hides them least. Ask for an L or M curl so the lashes lift clear of the fold. An open eye map is a softer place to start.",
      },
      {
        q: "Can I try a doll eye lash map on my own eyes?",
        a: "Yes. Lash Try-On has Doll Eye and Open Eye styles you can try on your own selfie for free, change in millimetres and save for your lash artist.",
      },
    ],
    related: [
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
      ["/blog/cat-eye-lash-map/", "Cat eye lash map: lengths, curl and who it suits"],
      ["/lash-map-for-downturned-eyes/", "Lash map for downturned eyes"],
      ["/lash-extension-styles/", `All ${LASH_STYLES.length} lash extension styles`],
    ],
  },
  {
    slug: "try-nail-designs-on-your-hand",
    published: "2026-12-24",
    updated: "2026-12-24",
    title: "How to Try Nail Designs on Your Hand Online, Free",
    seoTitle: "Try Nail Designs on Your Hand Online: Free Nail Art Try-On",
    description:
      "How to try nail designs, colours and shapes on a photo of your own hand for free in your browser: every nail art design, accent nails, tips for a realistic preview, and what a try-on can't show.",
    ogTitle: "How to try nail designs on your hand online, free",
    lead:
      "Saving nail pictures from other people's hands only tells you so much: the same chrome or French tip looks different on your skin, your fingers and your nail length. A nail try-on puts the design on a photo of your own hand. Here's how to do it for free in your browser, every design you can try, how to get a realistic preview, and what a preview can't tell you.",
    answer: `<p class="answer"><strong>The short answer:</strong> open the free <a href="/nails/">nail try-on</a>, hold the back of your hand to the live camera or upload a photo of it, then pick a colour, one of ${NAIL_DESIGNS.length} nail art designs, a finish, a shape and a length. Tap single nails to make accents, save the looks you like, compare four side by side on your hand, and send the picture to your nail tech. It runs in your browser, so there's no app to download and your photo stays on your device.</p>`,
    toc: [
      ["steps", "Try a nail design on your hand, step by step"],
      ["designs", "Every nail art design you can try"],
      ["finish", "Finishes, shapes and length"],
      ["accent", "Accent nails and mixed sets"],
      ["looks", "Trending looks in one tap"],
      ["photo", "How to get a realistic preview"],
      ["limits", "What a try-on can't show you"],
      ["app", "Browser try-on or nail design app?"],
    ],
    body: () => `
<h2 id="steps">Try a nail design on your hand, step by step</h2>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> on your phone or computer. There's nothing to install and no sign-up.</li>
<li>Hold the back of your hand to the <strong>live camera</strong> to see polish on your nails as you move, or upload a photo of your hand. You can take a photo from the camera view to keep editing it.</li>
<li>The page finds your fingers and places a nail on each one, right in your browser.</li>
<li>Pick a <strong>trending look</strong>, or build your own: colour, nail art design, finish, shape and length.</li>
<li>Tap any single nail to give it its own colour or design, or to move and resize it if it sits a little off.</li>
<li>Tap <strong>Save look</strong> on the ones you like, then compare up to four side by side on your hand.</li>
<li>Save the picture, or send it to your nail tech so they can see exactly what you want.</li>
</ol>

<h2 id="designs">Every nail art design you can try</h2>
<p>These are the ${NAIL_DESIGNS.length} designs in the try-on. Designs marked "two colours" use a second colour you pick, for example milky white, gold or black.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Design</th><th scope="col">What it looks like</th><th scope="col">Colours</th></tr></thead>
<tbody>
${NAIL_DESIGNS.map((d) => `<tr><td><strong>${esc(d.name)}</strong></td><td>${esc(DESIGN_NOTES[d.id])}</td><td>${d.accent ? "Two colours" : "One colour"}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>A good way to choose is to try the same design in two or three colours. A French tip in classic white, a chrome in silver and the same chrome in pink can feel like three different manicures.</p>

<h2 id="finish">Finishes, shapes and length</h2>
<p>Every design can take one of ${NAIL_FINISHES.length} finishes: ${joinAnd(NAIL_FINISHES.map((f) => f.name.toLowerCase()))}. The finish changes how light sits on the nail, so a matte red and a gloss red look quite different on camera.</p>
<p>Then set the shape (${shapeNames(NAIL_SHAPES.map((s) => s.id))}) and the length (${lengthNames()}). Long designs like marble or cat eye usually read best on medium or longer nails, while dots, half moons and solid colours work well short. If you're not sure which shape to pick, our guide to <a href="/blog/nail-shapes-for-your-hands/">nail shapes for your hands</a> goes through each one.</p>

<h2 id="accent">Accent nails and mixed sets</h2>
<p>Many sets don't use one design on all ten nails. In the try-on you can tap a single nail on your photo and give it its own colour, second colour, design or finish. That's how you test a glitter ring finger on a plain set, one heart nail on each hand, or a full mismatched set. Some trending looks already have different ring-finger nails, like ${ACCENT_LOOKS}.</p>

<h2 id="looks">Trending looks in one tap</h2>
<p>If you'd rather start from a finished look, the try-on has ${NAIL_LOOKS.length} ready-made ones, each with its own colour, design, finish, shape and length:</p>
<ul>
${NAIL_LOOKS.map((l) => `<li>${swatch(l.look.color)}<strong>${esc(l.name)}:</strong> ${esc(lookText(l))}</li>`).join("\n")}
</ul>
<p>Pick one, then change anything you like, for example keep the design but swap the shape, and save both to compare.</p>

<h2 id="photo">How to get a realistic preview</h2>
<ul class="check">
<li>Use the back of your hand, fingers a little apart and flat, with every nail in view.</li>
<li>Stand in soft daylight, near a window. Yellow indoor light and strong shadows change how colours look.</li>
<li>Keep the hand still and close enough that the nails are clear, not a tiny part of the picture.</li>
<li>If a nail sits off its finger, tap it and move or resize it.</li>
<li>Try a colour you already own first. If it looks like it does in real life, you can trust the rest more.</li>
</ul>
<p>Not sure which shade to start with? The try-on reads the skin tone in your photo and suggests colours that tend to suit it. Our guide to <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a> explains how. You can also upload a picture with a colour you love and try its colours on your nails.</p>

<h2 id="limits">What a try-on can't show you</h2>
<p>A try-on is a preview, not a manicure. It's good for comparing designs, colours, shapes and lengths on your own hand, and for showing your nail tech what you want. It won't show:</p>
<ul>
<li><strong>How opaque a real polish is:</strong> some shades need two or three coats, and sheer polishes show more of your natural nail.</li>
<li><strong>Exact effects:</strong> real chrome powder, magnetic cat eye and glitter catch light in ways a flat picture can only suggest.</li>
<li><strong>What your nails can hold:</strong> long coffin or stiletto nails usually need gel or acrylic extensions. Your nail tech can tell you what your natural nails can take.</li>
<li><strong>Hand-painted detail:</strong> a nail artist's own designs will differ from the try-on's patterns. Use the picture as a starting point for the conversation.</li>
</ul>

<h2 id="app">Browser try-on or nail design app?</h2>
<p>App stores have many nail design apps. They need a download, some use AI to make new nail art, and some ask for an account or charge for more designs. A browser try-on like ours does one thing: it puts real-looking polish on your own hand so you can compare looks.</p>
<ul>
<li><strong>No download:</strong> it opens from a link, on phone or computer.</li>
<li><strong>Private:</strong> your photo is processed on your device and isn't uploaded.</li>
<li><strong>Free:</strong> all designs, colours, finishes and shapes, with no account.</li>
</ul>
<p>If you want brand-new AI-made designs, an app may suit you better. If you want to see a design you already have in mind on your own hand, the browser is quicker.</p>
<p>Nail techs and salons can have their own version of the try-on, with their name, colours and booking button, so clients can choose a design before the appointment. <a href="/#contact">Ask about a salon version</a>.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> the designs, finishes, shapes, lengths and trending looks listed here come straight from the nail try-on's own code, so what you read matches what you see on the page. We describe other nail apps only in general terms, because they change often.</p>`,
    cta: {
      h: "Try nail designs on your hand now",
      p: "Use the live camera or a photo of your hand. Free, no sign-up, and your photo never leaves your device.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "How can I try nail designs on my own hand?",
        a: "Open the free nail try-on on lashtryon.com, hold your hand to the live camera or upload a photo of the back of your hand, and pick a colour, design, finish, shape and length. You can tap single nails for accents and compare saved looks side by side.",
      },
      {
        q: "Is there a free nail design app with no download?",
        a: "Yes. The nail try-on on lashtryon.com runs in your phone or computer browser, so there's nothing to install and no account. All designs, colours, finishes and shapes are free.",
      },
      {
        q: "Is my hand photo uploaded anywhere?",
        a: "No. The try-on finds your fingers and draws the nails in your browser, so your photo stays on your device unless you choose to save or send the picture.",
      },
      {
        q: "Which nail art designs can I try?",
        a: `${joinAnd(NAIL_DESIGNS.map((d) => d.name))}, in ${NAIL_FINISHES.length} finishes and ${NAIL_SHAPES.length} shapes.`,
      },
      {
        q: "How accurate is a virtual nail try-on?",
        a: "It's good for comparing colours, designs, shapes and lengths on your own hand. It can't show how many coats a real polish needs or exactly how chrome, glitter or magnetic polish catch light, so treat it as a preview to show your nail tech.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try designs on your hand"],
      ["/blog/nail-shapes-for-your-hands/", "Nail shapes for your hands: which shape suits you"],
      ["/blog/nail-colors-for-skin-tone/", "Nail colors for your skin tone"],
      ["/blog/how-to-try-on-lash-extensions-online/", "How to try on lash extensions online"],
    ],
  },
  {
    slug: "best-virtual-lash-try-on",
    published: "2026-12-22",
    updated: "2026-12-22",
    title: "Best Virtual Lash Try-On Apps and Websites, Compared",
    seoTitle: "Best Virtual Lash Try-On: 5 Apps and Websites Compared",
    description:
      "Five virtual lash try-on tools compared: free or paid, app or browser, whether your photo is uploaded and whether you get lash lengths in mm to book with.",
    ogTitle: "Best virtual lash try-on apps and websites, compared",
    lead:
      "Virtual lash try-ons range from quick AI filters to tools that build a lash map you can book. We make Lash Try-On, so it's in this list, but every row below comes from each tool's own page, and we've said where another tool is the better pick.",
    answer: `<p class="answer"><strong>The short answer:</strong> for a free try-on in your browser with no app and lash lengths in millimetres you can take to your lash artist, use <a href="/">Lash Try-On</a>. For a free iPhone app with a live camera, LashMuse. For lash artists who want booking and a client list in the same app, Lash Create. For lash brands that want try-on in their own shop, Perfect Corp's business try-on.</p>`,
    toc: [
      ["table", "The five tools at a glance"],
      ["each", "What each one is best for"],
      ["choose", "How to choose"],
      ["checked", "How we checked"],
    ],
    body: () => `
<h2 id="table">The five tools at a glance</h2>
<p>Checked on each tool's own page in November and December 2026. Prices and features change, so check before you pay.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Tool</th><th scope="col">Price</th><th scope="col">Where</th><th scope="col">Lash map in mm</th><th scope="col">Photo</th></tr></thead>
<tbody>
<tr><td><strong>Lash Try-On</strong></td><td>Free, no sign-up</td><td>Browser, no app</td><td>Yes, 5 points, adjustable</td><td>Stays on your device</td></tr>
<tr><td><strong>LightX AI Eyelash Filter</strong></td><td>Listed as free</td><td>Browser, plus a separate app</td><td>Not mentioned</td><td>Uploaded to the service</td></tr>
<tr><td><strong>LashMuse</strong></td><td>Free, optional ad for some exports</td><td>iPhone and iPad app</td><td>Not mentioned</td><td>Processed on the device</td></tr>
<tr><td><strong>Lash Create</strong></td><td>Free download, subscriptions from $9.99 a month</td><td>iPhone and iPad app</td><td>Not mentioned in mm</td><td>Not stated</td></tr>
<tr><td><strong>Perfect Corp eyelash try-on</strong></td><td>Business pricing, free trial and demo</td><td>Built into a brand's site or app</td><td>Not mentioned</td><td>Live camera or upload</td></tr>
</tbody>
</table></div>

<h2 id="each">What each one is best for</h2>
<h3>Lash Try-On: choosing a set you'll book</h3>
<p>Free in the browser, with ${LASH_STYLES.length} styles from natural to mega volume. It sizes the lashes from your iris, so 10 mm looks like 10 mm on your eye, and maps them at the inner corner, iris start, pupil, iris end and outer corner. You can change each length, the curl and the fullness, then send the look to your lash artist. Salons can have their own version with their name, lash menu and booking button. It doesn't record video or offer AI makeovers.</p>
<h3>LightX AI Eyelash Filter: a quick AI look</h3>
<p>A web tool where you upload a photo, pick a preset such as natural, wispy, cat eye or doll eye, and generate an image. Good for a fast idea of a look. Its page doesn't mention lash lengths, and the photo is uploaded to the service.</p>
<h3>LashMuse: a free iPhone app with live camera</h3>
<p>Six lash designs on a photo or the live camera, with adjustable intensity and colour-lens looks, made for sharing. Its listing says face analysis runs on your device. It's iPhone and iPad only, and doesn't give lash maps.</p>
<h3>Lash Create: an app for lash artists</h3>
<p>Built for artists rather than clients: 8 styles, 6 curls and over 250 variations for planning sets, plus a booking system, client list, payments and a salon website. Free to download, with Premium, Individual and Salon subscriptions; its listing shows plans from $9.99 a month.</p>
<h3>Perfect Corp: try-on for lash brands</h3>
<p>A business tool for lash brands and studios to add try-on to their own website or app, with live camera, photo upload and eye shape recommendations. Pricing is through sales, with a free trial and demo. Not something a client downloads.</p>

<h2 id="choose">How to choose</h2>
<ul class="check">
<li><strong>Choosing extensions to book:</strong> pick a tool that shows lengths in mm, so your lash artist can follow the look. Lash Try-On does this for free.</li>
<li><strong>Just playing with looks:</strong> LightX or LashMuse are quick and free.</li>
<li><strong>Running a lash business:</strong> Lash Create if you want booking and a client list in one app; <a href="/lash-try-on-for-salons/">Lash Try-On for salons</a> if you want a try-on with your own menu and booking link that clients open from your bio.</li>
<li><strong>Selling lashes online:</strong> Perfect Corp's business try-on.</li>
</ul>
<p>Whatever you use, check the photo privacy. A try-on that runs on your device never needs to send your face anywhere.</p>

<h2 id="checked">How we checked</h2>
<p>We read each tool's own website or App Store listing and only included what it states. Where a page doesn't say something, the table says "not mentioned" or "not stated" rather than guessing. If you make one of these tools and something here is out of date, <a href="/about/">tell us</a> and we'll fix it.</p>`,
    cta: {
      h: "Try lashes on your selfie, free",
      p: `See ${LASH_STYLES.length} lash styles on your own eyes in real millimetres. No app, no sign-up, and your photo never leaves your phone.`,
      btn: "Open the free lash try-on",
    },
    howMade: `<p class="how-made"><strong>How this comparison was made:</strong> every fact about another tool comes from that tool's own website or App Store listing, read in November and December 2026, and nothing is guessed where a page is silent. We make Lash Try-On, and its facts come from the try-on itself.</p>`,
    faqs: [
      {
        q: "What is the best free virtual lash try-on?",
        a: "For a free try-on in the browser with lash lengths in mm you can book with, Lash Try-On. For a free iPhone app with a live camera, LashMuse. For a quick AI image, LightX's eyelash filter.",
      },
      {
        q: "Can I try on lash extensions online without an app?",
        a: "Yes. Lash Try-On and LightX's eyelash filter both run in the browser. Lash Try-On processes your photo on your device and lets you adjust each length in millimetres.",
      },
      {
        q: "Is there a virtual lash try-on for lash artists?",
        a: "Yes. Lash Create is an iPhone and iPad app for artists with booking built in. Lash Try-On offers salons their own branded try-on with their lash menu and a booking button, which clients open from a link.",
      },
      {
        q: "Do virtual lash try-ons upload my photo?",
        a: "Some do. LightX's filter works by uploading your photo. LashMuse's listing says face analysis runs on your device, and Lash Try-On never sends your photo to a server.",
      },
      {
        q: "Are virtual lash try-ons accurate?",
        a: "AI filters give a rough idea of a look. A try-on that sizes lashes in mm from your iris and maps them at the points lash artists use is much closer to what you'll get, though your artist will still fit the set to your natural lashes.",
      },
    ],
    related: [
      ["/blog/eyelash-extension-simulator/", "Eyelash salon simulator: be the lash artist on your own selfie"],
      ["/lash-extension-styles/", "All 13 lash extension styles, with maps in mm"],
      ["/blog/how-to-try-on-lash-extensions-online/", "How to try on lash extensions online"],
      ["/lash-try-on-for-salons/", "Lash try-on for lash salons"],
    ],
  },
  {
    slug: "nail-shapes-for-your-hands",
    published: "2026-12-22",
    updated: "2026-12-22",
    title: "Nail Shapes for Your Hands: Which Shape Suits You, and How to Try It",
    seoTitle: "Best Nail Shape for Your Hands: Short Fingers, Wide Nail Beds",
    description:
      "Which nail shape suits short fingers, long fingers, wide or narrow nail beds and busy hands, almond vs coffin and oval vs squoval, and how to try all seven shapes on your own hand.",
    ogTitle: "Nail shapes for your hands: which shape suits you",
    lead:
      "The shape you file your nails into changes how long your fingers look, how wide your nails look and how easily they chip. Here's what each of the seven common shapes does, which ones nail techs usually suggest for short fingers, long fingers, wide or narrow nail beds and busy hands, and how to see every shape on a photo of your own hand before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> curved shapes, like ${shapeNames(["oval", "almond", "round"])}, make short fingers look longer and wide nail beds look slimmer. Straight-edged shapes, like ${shapeNames(["square", "coffin"])}, suit long, slim fingers and narrow nail beds. ${shapeName("squoval")} is the safe middle that works on most hands and lengths, and ${shapeNames(["round", "squoval"])} are the most practical for short nails and busy hands. ${shapeName("coffin")} and ${shapeName("stiletto").toLowerCase()} need real length, which usually means extensions. The free <a href="/nails/">nail try-on</a> puts all seven shapes on a photo of your own hand, so you can check before you file.</p>`,
    toc: [
      ["shapes", "The seven nail shapes at a glance"],
      ["short", "Best nail shapes for short fingers"],
      ["long", "Nail shapes for long, slim fingers"],
      ["wide", "Nail shapes for wide nail beds"],
      ["narrow", "Nail shapes for narrow nail beds"],
      ["busy", "Short nails, weak nails and busy hands"],
      ["vs", "Almond vs coffin, oval vs squoval"],
      ["try", "Try every shape on your own hand"],
    ],
    body: () => `
<h2 id="shapes">The seven nail shapes at a glance</h2>
<p>These are the seven shapes in the nail try-on, and the ones most salon menus offer. "Length it needs" is the shortest length where the shape reads clearly; you can always go longer.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Shape</th><th scope="col">What it looks like</th><th scope="col">Length it needs</th></tr></thead>
<tbody>
${SHAPE_GUIDE.map((s) => `<tr><td><strong>${esc(shapeName(s.id))}</strong></td><td>${esc(s.look)}</td><td>${esc(s.length)}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>Shape and length work together. A short almond and a long almond give quite different looks, so it's worth checking both when you try a shape.</p>

<h2 id="short">Best nail shapes for short fingers</h2>
<p>The aim with short fingers is to draw the eye past the fingertip, so the finger reads longer. Shapes that taper do that best:</p>
<ul>
<li><strong>Oval and almond:</strong> the curved, narrowing tip carries the line of the finger on. Even a little length past the fingertip helps.</li>
<li><strong>Round:</strong> the best pick if you keep your nails short. It follows the fingertip and doesn't make the nail look wider.</li>
<li><strong>Squoval:</strong> a good middle if you want a straighter edge, as long as the corners are well softened.</li>
</ul>
<p>A wide, very square edge on a short nail tends to make short fingers look shorter, because it stops the line at a hard edge. Lighter or nude shades, and a little length, help too.</p>

<h2 id="long">Nail shapes for long, slim fingers</h2>
<p>Long, slim fingers can wear almost any shape, so the choice is mostly about style. Straight edges look especially good here:</p>
<ul>
<li><strong>Square and squoval:</strong> clean and modern, and they balance very long fingers so they don't look spindly.</li>
<li><strong>Coffin:</strong> the long, tapered sides and flat tip suit long fingers well.</li>
<li><strong>Stiletto and long almond:</strong> they'll look dramatic on long fingers. Keep in mind how much length they add to an already long hand.</li>
</ul>

<h2 id="wide">Nail shapes for wide nail beds</h2>
<p>The nail bed is the pink part of your nail. If yours is wider than it is long, shapes that narrow toward the tip make it look slimmer:</p>
<ul>
<li><strong>Oval and almond:</strong> the tapering sides pull the eye inward. They work best with at least a little length.</li>
<li><strong>Round:</strong> the easiest option on short nails.</li>
</ul>
<p>Square nails keep the full width all the way to the tip, so they tend to make wide nail beds look wider. If you love a straight edge, squoval with soft corners is a gentler version.</p>

<h2 id="narrow">Nail shapes for narrow nail beds</h2>
<p>Long, narrow nail beds can take straight edges, which add a little width:</p>
<ul>
<li><strong>Square:</strong> short or long, it widens a narrow nail.</li>
<li><strong>Squoval:</strong> a softer version that's easier to keep.</li>
<li><strong>Coffin:</strong> if you want length, it keeps the width of a square tip.</li>
</ul>
<p>Very pointed shapes, like stiletto, can make an already narrow nail look thinner still.</p>

<h2 id="busy">Short nails, weak nails and busy hands</h2>
<p>If you type a lot, work with your hands, or your nails split easily, shapes without sharp corners or thin points last longest:</p>
<ul>
<li><strong>Round:</strong> nothing to catch, and the easiest to keep tidy.</li>
<li><strong>Squoval:</strong> the straight edge is strong, and the softened corners don't snag like a sharp square.</li>
<li><strong>Short oval:</strong> a little more elegant, still practical.</li>
</ul>
<p>Sharp square corners can catch and chip. Almond and stiletto are weakest at their narrow tip, and coffin and stiletto usually need gel or acrylic extensions to hold their shape, plus regular salon fills.</p>

<h2 id="vs">Almond vs coffin, oval vs squoval</h2>
<h3>Almond vs coffin nails</h3>
<p>Both taper from the base toward the tip. Almond ends in a soft rounded point, and coffin (also called ballerina) ends in a flat edge.</p>
<ul>
<li><strong>Almond:</strong> softer and more classic. It slims the fingers and works from medium length, so it's possible on strong natural nails.</li>
<li><strong>Coffin:</strong> bolder and more modern. It needs long length to look like a coffin, so it's usually done with extensions, and it suits long fingers best.</li>
</ul>
<h3>Oval vs squoval nails</h3>
<p>Oval is rounded all the way across the tip. Squoval is a square edge with rounded corners.</p>
<ul>
<li><strong>Oval:</strong> more elongating, so it's the better pick for short fingers or wide nail beds.</li>
<li><strong>Squoval:</strong> stronger at the edge and easier to keep, so it's a favourite for short natural nails and busy hands.</li>
</ul>

<h2 id="try">Try every shape on your own hand</h2>
<p>Advice like this describes most hands, not yours. The quickest way to know is to see the shapes on your own fingers.</p>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> and add a photo of the back of your hand, fingers a little apart, in good, even light. You can also use the live camera and take a photo.</li>
<li>Open the <strong>Shape</strong> tab and tap each shape: ${shapeNames(NAIL_SHAPES.map((s) => s.id))}.</li>
<li>Change the <strong>Length</strong> (${lengthNames()}) to see how much length each shape needs on your hand.</li>
<li>Tap <strong>Save look</strong> on the shapes you like, then compare up to four side by side on your hand.</li>
<li>Save the picture, or send it to your nail tech so they know exactly what to file.</li>
</ol>
<p>Some of the try-on's trending looks already come with a shape, for example ${TREND_SHAPES}. It all runs in your browser, so your photo isn't uploaded anywhere.</p>
<p>Once you've picked a shape, our guide to <a href="/blog/nail-colors-for-skin-tone/">nail colors for your skin tone</a> helps with the shade.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> the shapes and lengths listed here are the same ones the nail try-on draws, so what you read matches what you see. The advice on which shape suits which hand is common salon guidance, not a rule. Your nail tech can also tell you what your natural nails can hold.</p>`,
    cta: {
      h: "See all seven nail shapes on your hand",
      p: "Upload a photo of your hand or use the live camera. Free, no sign-up, and your photo never leaves your phone.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "What nail shape is best for short fingers?",
        a: "Shapes that taper make short fingers look longer: oval and almond, or round if you keep your nails short. A little length past the fingertip helps. Wide, very square edges tend to make short fingers look shorter.",
      },
      {
        q: "What nail shape is best for wide nail beds?",
        a: "Oval and almond make wide nail beds look slimmer, because the sides narrow toward the tip. On short nails, round is the easiest option. Square nails tend to make wide nail beds look wider.",
      },
      {
        q: "What is the most practical nail shape?",
        a: "Round and squoval. They have no sharp corners or thin points, so they chip and snag less, and they work on short natural nails.",
      },
      {
        q: "Is almond or coffin better?",
        a: "Almond is softer, slims the fingers and works from medium length, so it's possible on strong natural nails. Coffin is bolder, needs long length and is usually done with extensions. Coffin suits long fingers best.",
      },
      {
        q: "How can I see which nail shape suits me?",
        a: "Try them on a photo of your hand. The free nail try-on on lashtryon.com shows round, oval, squoval, square, almond, coffin and stiletto nails in four lengths on your own fingers, and lets you compare saved looks side by side.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try shapes, colors and designs on your hand"],
      ["/blog/nail-colors-for-skin-tone/", "Nail colors for your skin tone"],
      ["/blog/try-nail-designs-on-your-hand/", "How to try nail designs on your hand online"],
      ["/about/", "About Lash Try-On"],
    ],
  },
  {
    slug: "nail-colors-for-skin-tone",
    published: "2026-12-21",
    updated: "2026-12-21",
    title: "Nail Colors for Your Skin Tone: Warm, Cool and Neutral Picks",
    seoTitle: "Nail Polish Colors for Your Skin Tone and Undertone",
    description:
      "Nail colors for warm, cool and neutral undertones, how to tell your undertone from your hand, and how to try each shade on your own nails for free.",
    ogTitle: "Nail colors for your skin tone: warm, cool and neutral picks",
    lead:
      "The same polish can look quite different from one hand to the next. Part of the reason is your skin's depth (how light or deep it is) and part is its undertone (warm, cool or neutral). Here's how to work out your undertone from your hand, which shades usually suit each one, and how to see them on a photo of your own nails before you paint or book.",
    answer: `<p class="answer"><strong>The short answer:</strong> warm undertones (golden or peachy skin) usually suit shades with yellow or orange in them, like ${nailList("warm", 4)}. Cool undertones (pink or rosy skin) usually suit shades with blue in them, like ${nailList("cool", 4)}. Neutral undertones sit in between and can wear most of both, and ${nailList("neutral", 4)} are easy places to start. These are rules of thumb, not rules. The free <a href="/nails/">nail try-on</a> reads your undertone from a photo of your hand and shows its picks on your own nails.</p>`,
    toc: [
      ["tone", "Skin tone and undertone are different things"],
      ["find", "How to find your undertone from your hand"],
      ["warm", "Nail colors for warm undertones"],
      ["cool", "Nail colors for cool undertones"],
      ["neutral", "Nail colors for neutral undertones"],
      ["nudes", "Finding a nude for your skin tone"],
      ["try", "See the shades on your own nails"],
      ["rules", "When to ignore the rules"],
    ],
    body: () => `
<h2 id="tone">Skin tone and undertone are different things</h2>
<p>Skin tone, or depth, is how light or deep your skin is: fair, medium or deep. Undertone is the colour under the surface: warm (golden, peachy or yellow), cool (pink, red or bluish) or neutral (a mix of both). Two people with the same depth can have different undertones.</p>
<p>Most advice on nail colour for your skin tone is really about undertone. Depth matters most for nudes, where the aim is a shade close to your skin. If your skin is fair, see our guide to the <a href="/blog/nail-colors-for-pale-skin/">best nail colors for pale skin</a>; if it is brown or deep, see the <a href="/blog/nail-colors-for-dark-skin/">best nail colors for dark skin</a>. If you're still choosing between shades, our guide on <a href="/blog/what-color-nails-should-i-get/">what color nails to get</a> also looks at occasion, season and nail length.</p>

<h2 id="find">How to find your undertone from your hand</h2>
<p>Three quick checks, all in daylight:</p>
<ul>
<li><strong>Veins on your inner wrist:</strong> blue or purple veins point to a cool undertone, greenish veins to warm, and a mix of both to neutral.</li>
<li><strong>Gold or silver:</strong> if silver jewellery looks better against your skin, you're probably cool. If gold does, you're probably warm. If both look fine, you're likely neutral.</li>
<li><strong>Sun:</strong> skin that burns easily is often cool, and skin that tans easily is often warm.</li>
</ul>
<p>These are clues, not answers. If they disagree with each other, you may be neutral, or the light may be throwing you off.</p>
<p>The <a href="/nails/">nail try-on</a> does a version of this from a photo. It samples the skin on the back of your hand, between the knuckles and the wrist and on the lower part of each finger, leaves out the darkest and brightest spots (shadows and shine), and sorts the colour into a warm, cool or neutral undertone and a fair, medium or deep tone. It shows what it found above its colour picks, for example "warm undertone, medium". Light and cameras change how skin looks, so treat its reading as a starting point too.</p>

<h2 id="warm">Nail colors for warm undertones</h2>
<p>Warm skin usually looks best next to shades with yellow, orange or gold in them: corals, orange-reds, peach, warm browns and gold. These are the shades the try-on suggests for a warm undertone:</p>
${nailTable("warm")}
<p>For a metallic, try gold before silver. If you love red, a brick or orange-based red is the warm version.</p>

<h2 id="cool">Nail colors for cool undertones</h2>
<p>Cool skin usually suits shades with blue or purple in them: blue-based reds and pinks, purples, and blues. These are the try-on's picks for a cool undertone:</p>
${nailTable("cool")}
<p>For a metallic, try silver before gold. For red, a cherry or berry shade is the cool version.</p>

<h2 id="neutral">Nail colors for neutral undertones</h2>
<p>A neutral undertone has a bit of warm and a bit of cool, so most shades on both lists work. The try-on's picks for neutral sit in the middle:</p>
${nailTable("neutral")}
<p>If the checks above gave you mixed answers, start with these.</p>

<h2 id="nudes">Finding a nude for your skin tone</h2>
<p>Nudes are where depth matters most, because a nude is meant to sit close to your own skin. The try-on has five, from lightest to deepest: ${NUDES.map((n) => `${swatch(n.hex)}${esc(n.name)}`).join(", ")}.</p>
<p>Try the one closest to your skin, then one lighter and one deeper, and save all three to compare them side by side. Warm skin often prefers a peachier or more golden nude, and cool skin a pinker one. If none is quite right, the try-on also takes any custom colour.</p>

<h2 id="try">See the shades on your own nails</h2>
<ol class="steps">
<li>Open the <a href="/nails/">nail try-on</a> and add a photo of the back of your hand, fingers a little apart, in good, even light. You can also use the live camera and take a photo.</li>
<li>Open the <strong>Colour</strong> tab. Your picks sit at the top, under "Picks for your skin", with the undertone it read.</li>
<li>Tap a shade to put it on your nails. Change the finish (gloss, matte, jelly, pearl, shimmer or metallic) and the shape if you like.</li>
<li>Save the looks you like and see up to four side by side on your hand.</li>
<li>Save the picture, or send it to your nail tech.</li>
</ol>
<p>It all runs in your browser, so your photo isn't uploaded anywhere.</p>

<h2 id="rules">When to ignore the rules</h2>
<p>Undertone advice tells you which shades are easiest to wear, not which ones you're allowed to wear. If the shade you love is on the other list, try it anyway: see it in another finish, on a different shape, or only as an accent. In the try-on you can tap a single nail to give it its own colour, or use <strong>Accent ring fingers</strong> for a glitter accent, and keep a shade from your own list on the rest.</p>
<p>Trends often ignore undertone too. The try-on's trending looks, such as glazed donut, milky French and cherry mocha, are one tap each, so you can see how they sit on your hand before you commit.</p>`,
    howMade: `<p class="how-made"><strong>How this guide was made:</strong> the shade lists here come from the same colour settings the nail try-on uses for its "Picks for your skin", so what you read matches what you see. Undertone picks are a common salon rule of thumb, not a rule, and light can change how any colour looks on your hand.</p>`,
    cta: {
      h: "Try these shades on your own nails",
      p: "Upload a photo of your hand or use the live camera. Free, no sign-up, and your photo never leaves your phone.",
      btn: "Open the nail try-on",
      href: "/nails/",
    },
    faqs: [
      {
        q: "What nail colors suit warm undertones?",
        a: "Shades with yellow, orange or gold in them usually suit warm undertones: coral, tangerine, brick, peach, mocha, butter yellow and gold.",
      },
      {
        q: "What nail colors suit cool undertones?",
        a: "Shades with blue or purple in them usually suit cool undertones: cherry and berry reds and pinks, lilac, plum, cobalt, navy and silver.",
      },
      {
        q: "How do I know my undertone?",
        a: "Look at the veins on your inner wrist in daylight: blue or purple suggests cool, greenish suggests warm, and a mix suggests neutral. Whether gold or silver jewellery looks better on you is another clue. The free nail try-on on lashtryon.com also reads your undertone from a photo of the back of your hand.",
      },
      {
        q: "Is there an app that picks nail colors for my skin tone?",
        a: "Yes. The nail try-on on lashtryon.com is free and runs in your browser. It reads your skin from a photo of your hand, suggests eight shades for your undertone, and shows them on your own nails.",
      },
      {
        q: "Can I wear a color that isn't for my undertone?",
        a: "Yes. Undertone advice only tells you which shades are easiest to wear. Trying a shade in another finish, or as an accent nail, is an easy way to see whether it works for you.",
      },
    ],
    related: [
      ["/nails/", "Virtual nail try-on: try colors and designs on your hand"],
      ["/blog/nail-shapes-for-your-hands/", "Nail shapes for your hands: which shape suits you"],
      ["/blog/nail-colors-for-pale-skin/", "Best nail colors for pale skin"],
      ["/blog/nail-colors-for-dark-skin/", "Best nail colors for dark skin"],
    ],
  },
  {
    slug: "hybrid-lash-map",
    published: "2026-12-19",
    updated: "2026-12-19",
    title: "Hybrid Lash Map: Lengths in mm, Fan Mix and Eye Shape Picks",
    seoTitle: "Hybrid Lash Map in mm: Lengths, Mix and Eye Shape Guide",
    description:
      "A hybrid lash map in mm, point by point: the lengths to start from, how classic lashes and fans are mixed, cat eye and doll eye hybrids, and which suits your eyes.",
    ogTitle: "Hybrid lash map: lengths in mm, fan mix and eye shape picks",
    lead:
      "A hybrid set mixes single classic lashes with light volume fans, so it looks fuller than classic but softer than full volume. Here's a hybrid lash map in millimetres, how the mix works, how to turn it into a cat eye or doll eye hybrid, and how to see it on your own eyes before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a hybrid lash map starts short at the inner corner and builds to its longest lengths across the outer half of the eye. A good starting point, and the one the Hybrid style in <a href="/">Lash Try-On</a> uses, is <span class="code">${esc(style("hybrid").map.join("-"))} mm</span> in a C curl, with a light 3D fan on every second lash and classic lashes in between. The lengths decide the shape (natural, cat eye or doll eye). The mix of classics and fans decides how full it looks.</p>`,
    toc: [
      ["what", "What a hybrid lash map is"],
      ["map", "A starting hybrid lash map in mm"],
      ["mix", "How classic lashes and fans are mixed"],
      ["shapes", "Cat eye, doll eye and wispy hybrids"],
      ["eyes", "Which hybrid map suits your eye shape"],
      ["try", "Try a hybrid map on your own eyes"],
      ["artist", "What to agree with your lash artist"],
    ],
    body: () => {
      const h = style("hybrid");
      const points = ["Inner corner", "Iris start", "Pupil", "Iris end", "Outer corner"];
      const notes = [
        "Short, so the inner corner stays light and comfortable",
        "Starts to build",
        "Middle length, so the eye looks open",
        "Reaches full length",
        "Holds the same length, so the outer corner looks full without a sharp wing",
      ];
      return `
<h2 id="what">What a hybrid lash map is</h2>
<p>A lash map gives one length at each of five points along your eye: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. A hybrid lash map is a lash map for a hybrid set, which mixes classic lashes (one extension on one natural lash) with small handmade fans of two to four very fine extensions.</p>
<p>So a hybrid map answers two questions. The lengths say where the set is longest, which gives it its shape. The mix says how many lashes get a fan instead of a single classic, which gives it its fullness and texture.</p>

<h2 id="map">A starting hybrid lash map in mm</h2>
<p>This is the map behind the Hybrid style in the try-on. Its spec card reads <span class="code">${esc(spec("hybrid"))}</span>.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Point on the eye</th><th scope="col">Length</th><th scope="col">Why</th></tr></thead>
<tbody>
${h.map.map((v, i) => `<tr><td><strong>${points[i]}</strong></td><td>${v} mm</td><td>${notes[i]}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>It's the same set of lengths as the Wispy style, but without the longer spikes, so it reads as soft and full rather than textured. These are starting lengths, not rules. Your lash artist will fit them to the length and strength of your own lashes.</p>

<h2 id="mix">How classic lashes and fans are mixed</h2>
<p>There's no single fixed ratio for a hybrid. Artists change the mix to suit how full you want the set and how many natural lashes you have. The idea is always the same: fans add darkness and fullness, and classics in between keep the set looking light and natural.</p>
<ul>
<li><strong>In the try-on:</strong> the Hybrid style puts a 3D fan on every second lash, with a classic lash in between, so it's roughly half and half.</li>
<li><strong>Fan size:</strong> open the lash map editor and change the type. A 2D hybrid is softer. Going above 3D moves the set towards volume, and the try-on switches to a finer, safe thickness for that fan size: 0.10 mm for 3D, 0.07 mm for 4D and 5D.</li>
<li><strong>Thickness:</strong> in the try-on, every lash in the set uses the one thickness on the spec card. In the salon, many artists use a thicker extension for the classics than for the fans, so ask what they'd use on your lashes.</li>
</ul>
<p>For how hybrid compares with classic and full volume, see <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>.</p>

<h2 id="shapes">Cat eye, doll eye and wispy hybrids</h2>
<p>"Hybrid" describes the lash type, not the shape. You can give a hybrid set any lash map. These are the maps from the try-on that work well as hybrids:</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Hybrid look</th><th scope="col">Lengths</th><th scope="col">What it does</th></tr></thead>
<tbody>
<tr><td><strong>Natural hybrid</strong></td><td><span class="code">${esc(h.map.join("-"))} mm</span></td><td>Even, full set that builds gently to the outer half</td></tr>
<tr><td><strong>Cat eye hybrid</strong></td><td><span class="code">${esc(style("cat-eye").map.join("-"))} mm</span></td><td>Longest at the outer corner, for a lifted look</td></tr>
<tr><td><strong>Doll eye hybrid</strong></td><td><span class="code">${esc(style("doll-eye").map.join("-"))} mm</span></td><td>Longest at the pupil, for a rounder, more open eye</td></tr>
<tr><td><strong>Wispy hybrid</strong></td><td><span class="code">${esc(style("wispy").map.join("-"))} mm</span> plus spikes</td><td>Longer spikes on top for a textured look</td></tr>
</tbody>
</table></div>
<p>To make a cat eye or doll eye hybrid in the try-on, start from the Hybrid style and type the lengths from the table into the lash map editor. The fan mix stays the same. For spike lengths and placement, see our <a href="/blog/wispy-lash-map/">wispy lash map</a>, and for the full cat eye map, see the <a href="/blog/cat-eye-lash-map/">cat eye lash map</a>.</p>

<h2 id="eyes">Which hybrid map suits your eye shape</h2>
<p>These match the starting points in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide:</p>
<ul>
<li><strong>Almond eyes:</strong> almost any hybrid map works. A cat eye hybrid in a C or CC curl is an easy choice.</li>
<li><strong>Round eyes:</strong> a cat eye hybrid makes the eye look longer. The natural hybrid also works, because it keeps its length in the outer half.</li>
<li><strong>Hooded eyes:</strong> keep the longest lashes towards the middle, like an open eye map (7-9-11-10-8 mm), and use an L or M curl so the fans show past the fold.</li>
<li><strong>Downturned eyes:</strong> a doll eye hybrid in a CC or D curl lifts the middle of the eye. A long outer corner can pull the eye further down.</li>
<li><strong>Upturned eyes:</strong> a doll eye hybrid keeps the outer corner modest, so the tilt doesn't look sharp.</li>
<li><strong>Monolid eyes:</strong> the curl matters more than the map. An L or M curl lifts the lashes away from the lid.</li>
</ul>
<p>Not sure which shape you have? When you add a selfie, Lash Try-On reads your eye shape and suggests styles to start with.</p>

<h2 id="try">Try a hybrid map on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick Hybrid</strong> from the lash menu. The mix of classic lashes and 3D fans is drawn along your own lash line.</li>
<li><strong>Compare it.</strong> Use <strong>See all styles</strong> to put Hybrid next to Natural, Wispy and Volume on your eyes, so you can see where it sits between classic and volume.</li>
<li><strong>Change the map.</strong> Open the lash map editor and change any of the five points, 1 mm at a time, to make a cat eye or doll eye hybrid.</li>
<li><strong>Change the fans.</strong> Try 2D for a softer hybrid or 3D for a fuller one, and switch the curl from C to CC, D, L or M.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl, thickness and lash type printed underneath, ready to show your lash artist.</li>
</ol>

<h2 id="artist">What to agree with your lash artist</h2>
<p>A saved look gives your artist the lengths and the curl. Also tell them how full you want it, since that decides how many fans go in, and whether you want it to look smooth or textured. If your natural lashes are fine or sparse, they may suggest smaller fans or a shorter map so the set stays healthy.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Your hybrid set, in one note</h2>
<ul class="check">
<li>The lash map in mm, from your saved look</li>
<li>The shape: natural, cat eye, doll eye or wispy</li>
<li>How full: softer (2D fans) or fuller (3D fans)</li>
<li>Curl and thickness from the spec card</li>
</ul>
</section>`;
    },
    cta: {
      h: "See a hybrid set on your selfie",
      p: `Try Hybrid and the other ${LASH_STYLES.length - 1} styles on your own eyes, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try hybrid lashes",
      style: "hybrid",
    },
    faqs: [
      {
        q: "What is a hybrid lash map?",
        a: "It's a lash map for a hybrid set: one length at each of five points along the eye, for a set that mixes classic lashes with light volume fans. A common starting point is 7-9-10-11-11 mm in a C curl.",
      },
      {
        q: "What lengths are used for hybrid lashes?",
        a: "Often around 7 mm at the inner corner, building to 11 mm across the outer half. For a cat eye hybrid the outer corner goes longer, for example 12 to 13 mm. Your lash artist will adjust the lengths to what your natural lashes can hold.",
      },
      {
        q: "What is the ratio of classic to volume in a hybrid?",
        a: "There's no fixed ratio. Artists change the mix to suit how full you want the set. The Hybrid style in Lash Try-On puts a 3D fan on every second lash, so it's roughly half classic, half fans.",
      },
      {
        q: "Can a hybrid set be a cat eye or doll eye?",
        a: "Yes. Hybrid is the lash type, and cat eye or doll eye is the shape of the map. A cat eye hybrid is longest at the outer corner, and a doll eye hybrid is longest at the pupil.",
      },
      {
        q: "What curl is best for hybrid lashes?",
        a: "C is the usual starting point. CC or D gives more lift, and an L or M curl helps the lashes show on hooded eyes and monolids.",
      },
      {
        q: "Can I try a hybrid lash map on my own eyes?",
        a: "Yes. Lash Try-On has a Hybrid style you can try on your own selfie for free, change in millimetres and save for your lash artist.",
      },
    ],
    related: [
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume lashes"],
      ["/blog/wispy-lash-map/", "Wispy lash map: lengths, spikes and placement"],
      ["/blog/cat-eye-lash-map/", "Cat eye lash map: lengths in mm and curl"],
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
    ],
  },
  {
    slug: "cat-eye-lash-map",
    published: "2026-12-18",
    updated: "2026-12-18",
    title: "Cat Eye Lash Map: Lengths in mm, Curl and Who It Suits",
    seoTitle: "Cat Eye Lash Map in mm: Lengths, Curl and Eye Shape Guide",
    description:
      "A cat eye lash map in mm, point by point: how the lengths build to the outer corner, the curl to ask for, softer and bolder versions, and who it suits.",
    ogTitle: "Cat eye lash map: lengths in mm, curl and who it suits",
    lead:
      "A cat eye set gets its lift from one thing: the lashes get longer towards the outer corner. Here's a cat eye lash map in millimetres, how to make it softer or more dramatic, which eye shapes it suits, and how to see it on your own eyes before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a cat eye lash map starts short at the inner corner and is longest at the outer corner. A good starting point, and the one the Cat Eye style in <a href="/">Lash Try-On</a> uses, is <span class="code">${esc(style("cat-eye").map.join("-"))} mm</span> in a C curl, 0.15 mm classic lashes. It suits almond and round eyes best. On downturned eyes, a long outer corner can pull the eye further down.</p>`,
    toc: [
      ["what", "What makes a lash map a cat eye"],
      ["map", "A starting cat eye lash map in mm"],
      ["versions", "Softer and bolder versions"],
      ["shapes", "Which eye shapes suit a cat eye"],
      ["types", "Classic, hybrid and volume cat eye"],
      ["try", "Try a cat eye map on your own eyes"],
      ["artist", "What to agree with your lash artist"],
    ],
    body: () => {
      const c = style("cat-eye");
      const points = ["Inner corner", "Iris start", "Pupil", "Iris end", "Outer corner"];
      const notes = [
        "Short, so the inner corner stays light and comfortable",
        "Starts to build",
        "Middle length, so the eye still looks open",
        "The step up that starts the lift",
        "Longest point: this is what pulls the eye outwards",
      ];
      return `
<h2 id="what">What makes a lash map a cat eye</h2>
<p>A lash map gives one length at each of five points along your eye: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. In a cat eye map the numbers keep rising from the inner corner to the outer corner, so the longest lashes sit at the outside of the eye.</p>
<p>That outward pull is what makes the eye look longer and lifted, a bit like winged eyeliner. Many cat eye sets also angle the outer lashes slightly towards the temple, which adds to the sweep. In the try-on, the Cat Eye style leans its lashes a little towards the outer corner for this reason.</p>

<h2 id="map">A starting cat eye lash map in mm</h2>
<p>This is the map behind the Cat Eye style in the try-on. Its spec card reads <span class="code">${esc(spec("cat-eye"))}</span>.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Point on the eye</th><th scope="col">Length</th><th scope="col">Why</th></tr></thead>
<tbody>
${c.map.map((v, i) => `<tr><td><strong>${points[i]}</strong></td><td>${v} mm</td><td>${notes[i]}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>The jump of 2 mm between the pupil and where the iris ends is the part that makes it read as a cat eye. A map that rises by only 1 mm at each step looks more like a natural set. These are starting lengths, not rules. Your lash artist will fit them to the length and strength of your own lashes.</p>

<h2 id="versions">Softer and bolder versions</h2>
<p>Three other maps in the try-on move length towards the outer part of the eye. They're useful if a full cat eye feels like too much, or not enough:</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Style</th><th scope="col">What it looks like</th><th scope="col">Spec card</th></tr></thead>
<tbody>
<tr><td><strong>Squirrel</strong></td><td>${esc(style("squirrel").blurb)}</td><td><span class="code">${esc(spec("squirrel"))}</span></td></tr>
<tr><td><strong>Cat Eye</strong></td><td>${esc(c.blurb)}</td><td><span class="code">${esc(spec("cat-eye"))}</span></td></tr>
<tr><td><strong>Fox Eye</strong></td><td>${esc(style("fox-eye").blurb)}</td><td><span class="code">${esc(spec("fox-eye"))}</span></td></tr>
<tr><td><strong>Doll Eye</strong></td><td>${esc(style("doll-eye").blurb)}. The opposite of a cat eye</td><td><span class="code">${esc(spec("doll-eye"))}</span></td></tr>
</tbody>
</table></div>
<ul>
<li><strong>Squirrel</strong> is the softer option (see our <a href="/blog/squirrel-lash-map/">squirrel lash map</a>). It peaks where the iris ends and then drops back at the outer corner, so you get lift without a long, swept corner.</li>
<li><strong>Fox Eye</strong> is the bolder one. The outer corner goes to 14 mm and the lashes sweep further outwards, for a snatched look.</li>
<li><strong>Doll Eye</strong> is longest at the pupil instead (see our <a href="/blog/doll-eye-lash-map/">doll eye lash map</a>). If you're torn between a cat eye and a doll eye, try both on your selfie: one stretches the eye outwards, the other makes it look rounder and more open.</li>
</ul>

<h2 id="shapes">Which eye shapes suit a cat eye</h2>
<p>These match the starting points in our <a href="/lash-map-guide/">lash maps by eye shape</a> guide:</p>
<ul>
<li><strong>Almond eyes:</strong> a cat eye is one of the easiest choices. It stretches the shape a little further for a lifted look. A C or CC curl works well.</li>
<li><strong>Round eyes:</strong> a cat eye is a good fit, because length at the outer corner makes the eye look longer and less round. Squirrel does the same more softly.</li>
<li><strong>Hooded eyes:</strong> go carefully. Long outer lashes tend to disappear under the fold. A squirrel map with an L or M curl usually shows better than a full cat eye.</li>
<li><strong>Downturned eyes:</strong> a cat eye usually isn't the best pick. The long outer corner can make the downward slope look stronger. Lifting the middle of the eye, with a doll eye or open eye map, tends to work better.</li>
<li><strong>Upturned eyes:</strong> keep the outer corner modest. Your eyes already lift at the corner, and a long sweep can make the tilt look sharp.</li>
<li><strong>Monolid eyes:</strong> the curl matters more than the map. An L or M curl lifts the lashes away from the lid so the outer length actually shows.</li>
</ul>
<p>Not sure which shape you have? When you add a selfie, Lash Try-On reads your eye shape and suggests styles to start with.</p>

<h2 id="types">Classic, hybrid and volume cat eye</h2>
<p>"Cat eye" describes where the length goes, not how many lashes are in each fan. You can have it in any lash type:</p>
<ul>
<li><strong>Classic cat eye:</strong> one extension on each natural lash. This is how the Cat Eye style starts in the try-on, at 0.15 mm.</li>
<li><strong>Volume cat eye:</strong> open the lash map editor on Cat Eye and change the type to 3D or 5D. The try-on switches to a finer lash that's safe for that fan size, 0.10 mm for 3D and 0.07 mm for 5D, and keeps the same cat eye lengths.</li>
<li><strong>Hybrid cat eye:</strong> start from the Hybrid style, a mix of classic lashes and light 3D fans, and make the last two points longer in the lash map editor, for example 12 mm where the iris ends and 13 mm at the outer corner.</li>
</ul>
<p>For what 2D, 3D and 5D mean, and how the types compare, see <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>.</p>

<h2 id="try">Try a cat eye map on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick Cat Eye</strong> from the lash menu. The lengths are drawn along your own lash line.</li>
<li><strong>Compare it.</strong> Use <strong>See all styles</strong> to put Cat Eye next to Squirrel, Fox Eye and Doll Eye on your eyes.</li>
<li><strong>Change the map.</strong> Open the lash map editor and make any of the five points longer or shorter, 1 mm at a time. Shortening the outer corner by 1 or 2 mm gives a softer cat eye.</li>
<li><strong>Try another curl.</strong> Switch from C to CC or D for more lift, or to L or M for hooded eyes and monolids.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl and thickness printed underneath, ready to show your lash artist.</li>
</ol>

<h2 id="artist">What to agree with your lash artist</h2>
<p>A saved look gives your artist the exact map. Also tell them how dramatic you want the outer corner, and whether you'd like the lashes swept outwards or kept straight. If your natural lashes are short or fine, they may suggest a shorter outer corner so the set stays healthy.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Your cat eye set, in one note</h2>
<ul class="check">
<li>The lash map in mm, from your saved look</li>
<li>How bold: squirrel for soft, cat eye, or fox eye for dramatic</li>
<li>Lash type: classic, hybrid or volume</li>
<li>Curl and thickness from the spec card</li>
</ul>
</section>`;
    },
    cta: {
      h: "See a cat eye on your selfie",
      p: `Try Cat Eye and the other ${LASH_STYLES.length - 1} styles on your own eyes, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try cat eye lashes",
      style: "cat-eye",
    },
    faqs: [
      {
        q: "What is a cat eye lash map?",
        a: "A cat eye lash map gets longer from the inner corner to the outer corner, so the longest lashes sit at the outside of the eye. A common starting point is 8-9-10-12-13 mm in a C curl.",
      },
      {
        q: "What lengths are used for cat eye lashes?",
        a: "Often around 8 mm at the inner corner rising to 12 or 13 mm at the outer corner. Your lash artist will adjust the lengths to what your natural lashes can hold.",
      },
      {
        q: "What curl is best for cat eye lashes?",
        a: "C is the usual starting point. CC or D gives more lift, and an L or M curl helps the lashes show on hooded eyes and monolids.",
      },
      {
        q: "Do cat eye lashes suit hooded or downturned eyes?",
        a: "Often not as well. On hooded eyes the long outer lashes can hide under the fold, so a squirrel map with an L or M curl usually works better. On downturned eyes a long outer corner can make the eye look more downturned, so a map that lifts the middle tends to suit better.",
      },
      {
        q: "What's the difference between a cat eye and a fox eye?",
        a: "Both are longest at the outer corner. A fox eye has an even longer outer corner and sweeps the lashes further outwards. In Lash Try-On, Cat Eye is 8-9-10-12-13 mm and Fox Eye is 7-8-9-12-14 mm.",
      },
      {
        q: "Can I try a cat eye lash map on my own eyes?",
        a: "Yes. Lash Try-On has a Cat Eye style you can try on your own selfie for free, change in millimetres and save for your lash artist.",
      },
    ],
    related: [
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
      ["/blog/wispy-lash-map/", "Wispy lash map: lengths, spikes and placement"],
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume lashes"],
      ["/blog/how-to-try-on-lash-extensions-online/", "How to try on lash extensions online"],
    ],
  },
  {
    slug: "wispy-lash-map",
    published: "2026-12-16",
    updated: "2026-12-16",
    title: "Wispy Lash Map: Lengths, Spikes and Where to Place Them",
    seoTitle: "Wispy Lash Map in mm: Spike Lengths and Placement by Eye Shape",
    description:
      "A wispy lash map in mm: the base lengths, how much longer the spikes are, where to place spikes for your eye shape, and how to try wispy lashes on your selfie.",
    ogTitle: "Wispy lash map: lengths, spikes and where to place them",
    lead:
      "Wispy lashes get their texture from two layers: a soft base set and longer spikes spaced through it. Here's a wispy lash map in millimetres, how much longer the spikes usually are, where to put them for your eye shape, and how to see the look on your own eyes before you book.",
    answer: `<p class="answer"><strong>The short answer:</strong> a wispy lash map is a base map plus spikes. A good starting point, and the one the Wispy style in <a href="/">Lash Try-On</a> uses, is a base of <span class="code">${esc(style("wispy").map.join("-"))} mm</span> in a C curl with light 3D fans, and every fourth lash about 30% longer from just before the iris, which makes spikes of roughly 12 to 14 mm. Keep the inner corner free of spikes, and move the longest spikes to suit your eye shape.</p>`,
    toc: [
      ["what", "What makes a lash map wispy"],
      ["map", "A starting wispy lash map in mm"],
      ["spacing", "How many spikes, and how far apart"],
      ["placement", "Where to place spikes for your eye shape"],
      ["compare", "Wispy vs hybrid, wet look and anime lashes"],
      ["try", "Try a wispy map on your own eyes"],
      ["artist", "What to agree with your lash artist"],
    ],
    body: () => {
      const w = style("wispy");
      const points = ["Inner corner", "Iris start", "Pupil", "Iris end", "Outer corner"];
      const spikeAt = (v, i) => (i === 0 ? "No spikes" : `about ${Math.round(v * w.spikes.boost)} mm`);
      return `
<h2 id="what">What makes a lash map wispy</h2>
<p>A normal lash map gives one length at each of five points along your eye: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. A wispy map adds a second layer on top: spikes, which are lashes a few millimetres longer than the ones around them, spaced through the set.</p>
<p>The gap between the base and the spikes is what makes wispy lashes look fluttery and textured instead of even. The base is usually soft, with light fans or a hybrid mix, so the spikes stand out against it.</p>

<h2 id="map">A starting wispy lash map in mm</h2>
<p>This is the map behind the Wispy style in the try-on. Its spec card reads <span class="code">${esc(spec("wispy"))}</span>, with every fourth lash drawn as a spike about 30% longer than the base.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Point on the eye</th><th scope="col">Base length</th><th scope="col">Spike length</th></tr></thead>
<tbody>
${w.map.map((v, i) => `<tr><td><strong>${points[i]}</strong></td><td>${v} mm</td><td>${spikeAt(v, i)}</td></tr>`).join("\n")}
</tbody>
</table></div>
<p>Spike lengths are rounded to the nearest millimetre. In this map the spikes are about 3 mm longer than the lashes around them. A smaller gap of 1 to 2 mm gives a softer, more natural wispy look. A bigger gap makes the spikes stand out more, but very long spikes are heavier, so your lash artist will check what your natural lashes can carry.</p>
<p>The base here builds gently to the outer corner. If you want a different shape underneath the spikes, such as a cat eye or a doll eye, start from that base map instead. Our <a href="/lash-map-guide/">lash maps by eye shape</a> guide has a starting base map in mm for almond, round, hooded, downturned, upturned and monolid eyes.</p>

<h2 id="spacing">How many spikes, and how far apart</h2>
<p>The try-on puts a spike on every fourth lash. Lash artists space them differently from set to set, and the spacing changes the look as much as the length does:</p>
<ul>
<li><strong>Closer together</strong> (more spikes): a spikier, more dramatic set.</li>
<li><strong>Further apart</strong> (fewer spikes): a softer look, closer to a natural lash line.</li>
<li><strong>Even spacing</strong> along the lid looks balanced. Spikes grouped towards the outer corner pull the eye outwards, like a cat eye.</li>
</ul>
<p>Most wispy sets keep the inner corner short and free of spikes, because long lashes there can poke and make the eye look heavy. In the try-on, spikes start just before the point where the iris begins.</p>

<h2 id="placement">Where to place spikes for your eye shape</h2>
<p>The spikes draw attention to wherever they're longest, so place them the way you'd place length in any lash map.</p>
<ul>
<li><strong>Almond eyes:</strong> spikes spread evenly from the iris to the outer corner, or a little longer at the outer corner for lift.</li>
<li><strong>Round eyes:</strong> put the longest spikes in the outer third. That stretches the eye outwards so it looks longer and less round.</li>
<li><strong>Hooded eyes:</strong> keep the longest spikes near the centre, above the iris, and choose a lifting curl such as L or M. Long spikes at the outer corner tend to disappear under the fold.</li>
<li><strong>Downturned eyes:</strong> peak the spikes in the middle and keep the outer corner spikes short, so they don't pull the eye further down.</li>
<li><strong>Upturned eyes:</strong> spread the spikes evenly or peak them at the centre. Long outer spikes can make the tilt look sharp.</li>
<li><strong>Monolid eyes:</strong> the curl matters most. An L or M curl lifts the spikes away from the lid so they show.</li>
</ul>

<h2 id="compare">Wispy vs hybrid, wet look and anime lashes</h2>
<p>These styles are easy to mix up. Here's how they differ in the try-on, with each style's spec card:</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Style</th><th scope="col">What it looks like</th><th scope="col">Spec card</th></tr></thead>
<tbody>
<tr><td><strong>Wispy</strong></td><td>${esc(style("wispy").blurb)}</td><td><span class="code">${esc(spec("wispy"))}</span></td></tr>
<tr><td><strong>Hybrid</strong></td><td>${esc(style("hybrid").blurb)}, with no spikes</td><td><span class="code">${esc(spec("hybrid"))}</span></td></tr>
<tr><td><strong>Wet Look</strong></td><td>${esc(style("wet-look").blurb)}</td><td><span class="code">${esc(spec("wet-look"))}</span></td></tr>
<tr><td><strong>Anime</strong></td><td>${esc(style("anime").blurb)}</td><td><span class="code">${esc(spec("anime"))}</span></td></tr>
</tbody>
</table></div>
<p>Wispy and anime both use spikes. Anime spikes are thicker and more spaced out, every fifth lash, with very light lashes between them, so each spike stands on its own. Wispy spikes blend into a fuller base. For more on fans and what 2D or 3D means, see <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>.</p>

<h2 id="try">Try a wispy map on your own eyes</h2>
<ol class="steps">
<li><strong>Add a selfie.</strong> Face the camera straight on, eyes open, in soft daylight. The try-on sizes the lashes in millimetres from your iris.</li>
<li><strong>Pick Wispy</strong> from the lash menu. The spikes are drawn on your own lash line.</li>
<li><strong>Compare it.</strong> Use <strong>See all styles</strong> to put Wispy next to Hybrid and Anime on your eyes, and pick the amount of texture you like.</li>
<li><strong>Change the base map.</strong> Open the lash map editor and change the length at any of the five points. In the try-on the spikes follow the base, staying about 30% longer, so making the outer corner longer also makes the outer spikes longer.</li>
<li><strong>Try another curl.</strong> Switch from C to CC or D for more lift, or to L or M if you have hooded eyes or monolids.</li>
<li><strong>Save image.</strong> It saves your photo with the lash map, curl and thickness printed underneath, ready to show your lash artist.</li>
</ol>

<h2 id="artist">What to agree with your lash artist</h2>
<p>A saved look gives your artist the base map. Also tell them how spiky you want it, using words like "soft wispy" or "lots of spikes", and where you want the longest spikes. They'll fit the lengths to your natural lashes, and may make the spikes shorter if your own lashes are fine or short, so the set stays healthy.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Your wispy set, in one note</h2>
<ul class="check">
<li>The base map in mm, from your saved look</li>
<li>Spike spacing: every 3rd lash for spiky, every 4th or 5th for softer</li>
<li>Where the longest spikes go: even, centre or outer corner</li>
<li>Curl and thickness from the spec card</li>
</ul>
</section>`;
    },
    cta: {
      h: "See wispy lashes on your selfie",
      p: `Try Wispy and the other ${LASH_STYLES.length - 1} styles on your own eyes, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Try wispy lashes",
      style: "wispy",
    },
    faqs: [
      {
        q: "What is a wispy lash map?",
        a: "A wispy lash map is a base lash map with longer spikes spaced through it. A common starting point is a base of 7-9-10-11-11 mm in a C curl, with spikes of about 12 to 14 mm from the iris to the outer corner.",
      },
      {
        q: "How much longer should spikes be in wispy lashes?",
        a: "Usually a few millimetres longer than the lashes around them. The Wispy style in Lash Try-On makes spikes about 30% longer than the base, which is about 3 mm. A 1 to 2 mm gap looks softer, and your lash artist will keep the spikes to a length your natural lashes can hold.",
      },
      {
        q: "Where do you put the spikes in a wispy set?",
        a: "Spikes usually start around the iris and run to the outer corner, with the inner corner left soft. Put the longest spikes at the outer corner to lift and elongate the eye, or above the iris to open it up, for example on hooded or downturned eyes.",
      },
      {
        q: "Are wispy lashes good for hooded eyes?",
        a: "Yes, with the longest spikes near the centre of the eye and a lifting curl such as L or M, so the spikes come out from under the fold instead of being pushed down.",
      },
      {
        q: "What's the difference between wispy and anime lashes?",
        a: "Both have spikes. In anime lashes the spikes are thicker, further apart and stand alone between very light lashes. In wispy lashes the spikes blend into a fuller, textured base.",
      },
      {
        q: "Can I try wispy lashes on before I book?",
        a: "Yes. Lash Try-On has a Wispy style you can try on your own selfie for free, compare with other styles, adjust in millimetres and save for your lash artist.",
      },
    ],
    related: [
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume lashes"],
      ["/blog/how-to-try-on-lash-extensions-online/", "How to try on lash extensions online"],
      ["/blog/cat-eye-lash-map/", "Cat eye lash map: lengths in mm and curl"],
    ],
  },
  {
    slug: "how-to-try-on-lash-extensions-online",
    published: "2026-12-15",
    updated: "2026-12-15",
    title: "How to Try On Lash Extensions Online Before You Book",
    seoTitle: "How to Try On Lash Extensions Online (Free Virtual Try-On)",
    description:
      "Try lash extensions on your own selfie before you book: the photo to take, which styles to compare and what to show your lash artist. Free, no app.",
    ogTitle: "How to try on lash extensions online",
    lead:
      "You can see classic, hybrid and volume lash extensions on your own eyes before you book. Here's how to get a realistic preview from a virtual lash try-on, what to look at in each style, and how to turn the look you like into something your lash artist can work from.",
    answer: `<p class="answer"><strong>The short answer:</strong> take a front-facing selfie in soft daylight, open it in a <a href="/">virtual lash try-on</a>, try three or four styles on your own eyes and compare them side by side. Adjust the lash map if a style is close but not quite right, then save the look and show it to your lash artist. On Lash Try-On this is free, there's no sign-up, and your photo is never uploaded.</p>`,
    toc: [
      ["why", "Why try lashes online first"],
      ["photo", "Step 1: Take a photo the try-on can read"],
      ["shortlist", "Step 2: Start with styles that suit your eyes"],
      ["compare", "Step 3: Compare styles side by side"],
      ["look-at", "Step 4: What to look at in each style"],
      ["adjust", "Step 5: Fine-tune the lash map"],
      ["artist", "Step 6: Save the look for your lash artist"],
      ["limits", "What a try-on can't tell you"],
    ],
    body: () => `
<h2 id="why">Why try lashes online first</h2>
<p>A set of lash extensions stays on for weeks, and you keep paying for fills to maintain it. That's a long time to live with a style you picked from a photo of someone else's eyes. The same "cat eye" or "wispy" set looks different on round eyes than on almond or hooded eyes, and style names mean different things at different salons.</p>
<p>Trying lashes online closes that gap. You see the style on your own eye shape, at your own eye size, before anyone glues anything on. It also gives you and your lash artist a shared picture to talk about instead of "natural, but fuller".</p>

<h2 id="photo">Step 1: Take a photo the try-on can read</h2>
<p>A virtual lash try-on finds the points of your eyes in the photo and draws each lash along your lid. The clearer the photo, the more realistic the result. Use a selfie, or the camera right in the page, and check these four things:</p>
<ul class="check">
<li><strong>Face the camera straight on.</strong> Lash Try-On sizes lashes in millimetres using your iris, which is about 11.7 mm across in most adults. A tilted head throws that measurement off.</li>
<li><strong>Eyes open, looking at the lens.</strong> Half-closed eyes hide where your lid line really sits.</li>
<li><strong>Soft daylight, no strong shadows.</strong> A window in front of you works better than an overhead light.</li>
<li><strong>No glasses, face filling most of the photo.</strong> If your face is too small in the frame, the try-on tells you so.</li>
</ul>
<p>Leave your makeup as it is on a normal day. You want to see how the lashes look on the face you actually wear.</p>

<h2 id="shortlist">Step 2: Start with styles that suit your eyes</h2>
<p>There are ${LASH_STYLES.length} styles in the try-on, from Natural and Cat Eye to Mega Volume and Lash Lift. You don't need to try them all first. When you add a photo, Lash Try-On reads your eye shape (almond or round, the tilt of your eyes and how far apart they sit) and suggests styles to start with.</p>
<p>A few rules of thumb lash artists use:</p>
<ul>
<li><strong>Almond eyes</strong> suit most maps, so choose by mood: Cat Eye for lift, Natural for soft.</li>
<li><strong>Round eyes</strong> often look longer with the length moved outward, as in Cat Eye or Squirrel.</li>
<li><strong>Hooded eyes</strong> usually need the longest lashes near the centre and a lifting curl, so the fold doesn't push them down.</li>
<li><strong>Downturned eyes</strong> look lifted with a map that peaks in the middle and stays short at the outer corner.</li>
</ul>
<p>Our <a href="/lash-map-guide/">lash maps by eye shape</a> guide has a starting map in millimetres for each of these, plus upturned and monolid eyes.</p>

<h2 id="compare">Step 3: Compare styles side by side</h2>
<p>Switching back and forth between two styles is hard to judge. Use <strong>See all styles</strong> to see every style next to each other on your own eyes, then narrow it down to two or three. For each one, drag the before and after slider to see your own lashes against the set, and switch between the Eyes, Face and Whole photo views. A style can look great close up and too heavy from arm's length, which is how most people will see you.</p>
<p>If you're torn between lash types, read <a href="/classic-vs-hybrid-vs-volume-lashes/">classic vs hybrid vs volume lashes</a>. It explains what changes between them and what the 2D, 3D and 5D numbers mean.</p>

<h2 id="look-at">Step 4: What to look at in each style</h2>
<p>Most people judge a try-on by "do I like it?". These four questions make the choice faster and give your lash artist something precise to work with.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Look at</th><th scope="col">Why it matters</th></tr></thead>
<tbody>
<tr><td><strong>Where the longest lash sits</strong></td><td>Near the outer corner lifts and stretches the eye (cat eye, fox eye). In the middle it opens the eye up (doll eye, open eye).</td></tr>
<tr><td><strong>How dark the lash line is</strong></td><td>Classic gives definition. Volume fans make a darker, fuller line, like eyeliner.</td></tr>
<tr><td><strong>How much the lashes lift</strong></td><td>That's the curl. A stronger curl like D rises higher and looks more dramatic. A softer C looks more natural.</td></tr>
<tr><td><strong>Whether it looks like you</strong></td><td>Picture it at work, at the gym and with no makeup on. You'll wear it every day for weeks.</td></tr>
</tbody>
</table></div>

<h2 id="adjust">Step 5: Fine-tune the lash map</h2>
<p>Often a style is close but not right: the outer corner is a little too long, or the lashes look too heavy. Open the lash map editor and change it in the units lash artists use:</p>
<ul>
<li><strong>Length</strong> at five points: the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner, in millimetres.</li>
<li><strong>Curl</strong>: J, B, C, CC or D, plus the flat-base L and M curls.</li>
<li><strong>Type and thickness</strong>: classic, or volume fans from 2D to 8D. The try-on only offers pairs a lash artist would actually use, so you won't design a set your natural lashes can't hold.</li>
</ul>
<p>Every look shows a spec card under the photo. The Cat Eye style, for example, reads <span class="code">${esc(spec("cat-eye"))}</span>. That's 8 mm at the inner corner rising to 13 mm at the outer corner, in a C curl, 0.15 mm thick, classic.</p>

<h2 id="artist">Step 6: Save the look for your lash artist</h2>
<p>When you've found a look you like, tap <strong>Save image</strong>. It saves your photo with the lash map printed underneath, so your lash artist sees both the look and the numbers behind it. On phones you can share it straight to a message. Looks you save are kept on your device, so you can come back and compare later.</p>
<p>If your salon has its own version of the try-on, you can also tap <strong>Send my look</strong> to send the style and lash map to the salon on WhatsApp or by email, or tap <strong>Book</strong> to go straight to its booking page.</p>

<h2 id="limits">What a try-on can't tell you</h2>
<p>A virtual lash try-on shows you how a style looks. It can't see how strong your natural lashes are, how many you have, or how long they can safely carry. Your lash artist will check that at the appointment and may suggest a shorter length or a lighter thickness so your own lashes stay healthy. Take your saved look as the starting point for that conversation, not a fixed order.</p>
<p>If you have sensitive eyes or have reacted to lash glue before, ask the salon about a patch test before your first full set.</p>

<section class="panel" aria-labelledby="checklist-h">
<h2 id="checklist-h">Before your appointment</h2>
<ul class="check">
<li>Two or three styles you liked, saved as images with their lash maps</li>
<li>The one you'd choose if you had to pick now</li>
<li>Anything you didn't like, such as outer corners too long or a lash line too dark</li>
<li>How much upkeep you want: a natural classic set is lower-key than mega volume</li>
</ul>
</section>`,
    cta: {
      h: "Try lash extensions on your selfie",
      p: `Upload a photo and see all ${LASH_STYLES.length} styles on your own eyes. It's free, there's no sign-up, and your photo never leaves your phone.`,
      btn: "Try lashes on your selfie",
    },
    faqs: [
      {
        q: "Can I try on lash extensions online for free?",
        a: "Yes. On Lash Try-On you can try every style on your own selfie, compare them, change the lash map and save your look for free, with no sign-up and no app to download.",
      },
      {
        q: "How accurate is a virtual lash try-on?",
        a: "It depends on the tool. Lash Try-On sizes lashes in millimetres from your iris and places them at the same five points a lash artist maps, so a 10 mm lash looks like 10 mm on your eye. It's still a preview: your artist will fit the set to your natural lashes.",
      },
      {
        q: "Do I need to download an app to try lashes?",
        a: "No. Lash Try-On runs in your phone or computer browser, including the browsers inside Instagram, Facebook and TikTok.",
      },
      {
        q: "Is my photo uploaded when I try lashes online?",
        a: "Not on Lash Try-On. The photo is read and drawn on in your own browser, nothing is sent to a server, and nothing is kept after you close the page.",
      },
      {
        q: "Which lash style should I try first?",
        a: "Start with the styles the try-on suggests for your eye shape. If you've never had extensions, Natural or a hybrid set is a gentle first look, and you can compare it with something fuller using See all styles.",
      },
      {
        q: "Can I show my lash artist the look I tried on?",
        a: "Yes. Save image keeps your photo with the lash map in millimetres, curl, thickness and type printed underneath, which is the information your lash artist needs.",
      },
    ],
    related: [
      ["/blog/eyelash-extension-simulator/", "Eyelash salon simulator: be the lash artist on your selfie"],
      ["/blog/wispy-lash-map/", "Wispy lash map: lengths and spikes in mm"],
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume lashes"],
      ["/lash-try-on-for-salons/", "Lash try-on for lash salons"],
    ],
  },
  {
    slug: "eyelash-extension-simulator",
    published: "2026-12-15",
    updated: "2026-12-29",
    title: "Eyelash Salon Simulator: Be the Lash Artist on Your Own Selfie",
    seoTitle: "Eyelash Salon Simulator: Be the Lash Artist on Your Selfie",
    description:
      "A free, real-life eyelash salon simulator: pick the set, map lengths in mm, choose curl and thickness, and see the lashes on your own selfie.",
    ogTitle: "Eyelash salon simulator: be the lash artist on your own selfie",
    lead:
      "An eyelash salon simulator lets you play the lash artist: you choose the set, map the lengths, pick the curl and thickness, and see the finished lashes. Most lash salon games do that on a cartoon face. Here you do it on your own selfie, with the same measurements a real lash artist uses, and below are the checks that show whether any eyelash simulator is realistic.",
    answer: `<p class="answer"><strong>The short answer:</strong> an eyelash salon simulator, or eyelash simulator, is a tool that draws lash extensions onto a face so you can try a set the way a lash artist would build it. On your own photo, it also shows how a style looks on you before you book. The realistic ones size the lashes in millimetres to your eye, place them at the five mapping points lash artists use, and only offer curl and thickness combinations a real set can have. <a href="/">Lash Try-On</a> is a free eyelash simulator that works this way in your browser.</p>`,
    toc: [
      ["salon", "Play a lash salon on your own photo"],
      ["what", "What an eyelash simulator does"],
      ["kinds", "The three kinds of lash simulator"],
      ["checks", "Five checks for a realistic simulator"],
      ["test", "Test any simulator in two minutes"],
      ["artists", "Eyelash simulators for lash artists"],
      ["limits", "What no simulator can show"],
    ],
    body: () => `
<h2 id="salon">Play a lash salon on your own photo</h2>
<p>In a lash salon game you get a client, choose the lashes and apply them. <a href="/">Lash Try-On</a> follows the same steps a real lash appointment does, and the client is you:</p>
<ol class="steps">
<li><strong>The client sits down.</strong> Upload a selfie or use your camera. The simulator finds your eyes and measures them from your iris.</li>
<li><strong>The consultation.</strong> Look at the styles suggested for your eye shape, or tap See every style on you to compare all ${LASH_STYLES.length} side by side, from Natural to Mega Volume.</li>
<li><strong>Choose the set.</strong> Pick classic, hybrid or volume, and a shape such as cat eye, doll eye, wispy or squirrel.</li>
<li><strong>Map the lashes.</strong> Change the length at the five points artists use: inner corner, iris start, pupil, iris end and outer corner. A 10 mm lash is drawn at 10 mm on your eye.</li>
<li><strong>Curl and thickness.</strong> Switch between J, B, C, CC, D, L and M curls and the thicknesses a real lash line can hold, and watch the set change.</li>
<li><strong>The finished look.</strong> Save the image with its spec card, which lists the lash map, curl, thickness and type, ready to show a real lash artist.</li>
</ol>
<p>It's free, needs no app or sign-up, and your photo stays on your phone. If you came here for a lash salon game from an app store, this is the real-life version: the sets you build here are ones you can actually book.</p>

<h2 id="what">What an eyelash simulator does</h2>
<p>An eyelash simulator, or lash extension simulator, takes a photo of your face and adds lash extensions to it. You pick a style such as natural, cat eye or volume and see it on your own eyes instead of on a model's.</p>
<p>The aim is simple: a set of extensions stays on for weeks, so it's worth seeing a style on yourself before an artist spends a couple of hours applying it. How useful the preview is depends on how the simulator builds the lashes.</p>

<h2 id="kinds">The three kinds of lash simulator</h2>
<p>Most eyelash simulators you'll find fall into one of three groups.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Kind</th><th scope="col">How it works</th><th scope="col">Good for</th><th scope="col">Watch out for</th></tr></thead>
<tbody>
<tr><td><strong>Lash filters and overlays</strong></td><td>A picture of a lash strip is placed over your eye and stretched to fit.</td><td>A quick, fun look at a style.</td><td>The lashes aren't sized to your eye, and a style is a fixed picture you can't map.</td></tr>
<tr><td><strong>AI image generators</strong></td><td>An AI model makes a new version of your photo with lashes added.</td><td>Glossy, styled images.</td><td>The result can change your face, varies each time and has no lengths you can take to a salon.</td></tr>
<tr><td><strong>Measured simulators</strong></td><td>Finds the points of your eyes, measures them and draws each lash from a lash map.</td><td>Choosing a set you'll actually book.</td><td>Needs a clear, front-facing photo to measure well.</td></tr>
</tbody>
</table></div>
<p>Filters and AI images are fine for fun. If you're choosing a set to book, a measured simulator is the one that gives you numbers your lash artist can use.</p>

<h2 id="checks">Five checks for a realistic simulator</h2>
<ol class="steps">
<li><strong>Lengths in millimetres, sized to your eye.</strong> Lash extensions are sold and applied in mm, from about 6 mm to 15 mm or more. A realistic simulator needs a real scale on your photo. Lash Try-On takes it from your iris, which is about 11.7 mm across in most adults, so a 10 mm lash looks like 10 mm on your eye, whatever your phone or distance.</li>
<li><strong>Mapped at the points artists use.</strong> Lash artists set lengths at the inner corner, where the iris starts, the pupil, where the iris ends and the outer corner. A simulator that maps at those points on your own eye lets you see why a cat eye (${esc(style("cat-eye").map.join("-"))} mm) and a doll eye (${esc(style("doll-eye").map.join("-"))} mm) look so different with similar lengths.</li>
<li><strong>Curls you can name, seen from the front.</strong> J, B, C, CC and D curls lift more and more, and flat-base L and M curls lift sharply. From the front, a straighter curl points at the camera and looks shorter, while a stronger curl rises and lifts. A good simulator shows that difference, instead of drawing every curl the same.</li>
<li><strong>Only sets a real lash line can hold.</strong> Thicker lashes and bigger volume fans weigh more. Lash Try-On only offers safe pairs: classic from 0.10 to 0.20 mm, and volume at 0.05 mm up to 8D, 0.07 mm up to 5D and 0.10 mm up to 3D. If a simulator lets you pick 8D fans at 0.15 mm, it's showing you a set no artist should apply.</li>
<li><strong>Your photo stays private and your face stays yours.</strong> Look for a simulator that doesn't upload your photo and doesn't reshape your face. Lash Try-On reads and draws on the photo in your own browser and never sends it to a server.</li>
</ol>

<h2 id="test">Test any simulator in two minutes</h2>
<p>You can check how realistic an eyelash simulator is with your own photo:</p>
<ol class="steps">
<li><strong>Change one length.</strong> Set the outer corner to 9 mm, then to 13 mm. The lashes should grow by about the width of a third of your iris, not double in size.</li>
<li><strong>Swap the curl.</strong> Go from C to D. The lashes should rise and lift, and look a little longer from the front.</li>
<li><strong>Go from classic to volume.</strong> The lash line should get darker and fuller, while the lengths stay the same.</li>
<li><strong>Look at the corners.</strong> The inner corner should stay soft and short, and the set should carry on just past the outer corner along your lid, then taper.</li>
</ol>
<p>Every look in Lash Try-On shows a spec card you can check against, like <span class="code">${esc(spec("volume"))}</span> for the Volume style.</p>

<h2 id="artists">Eyelash simulators for lash artists</h2>
<p>Lash artists use simulators for consultations. A client who has already tried a few styles on their own eyes arrives knowing what they want, and the saved look shows the map, curl and thickness. That saves the "what does natural mean to you?" back and forth.</p>
<p>Salons can have their own version of Lash Try-On with their name, colours, lash menu and a booking button, and clients can send their chosen look straight to the salon on WhatsApp or by email. See <a href="/lash-try-on-for-salons/">lash try-on for salons</a> for how it works.</p>

<h2 id="limits">What no simulator can show</h2>
<p>A simulator shows a style on a photo. It can't feel how strong your natural lashes are or how many there are, and those decide what your lashes can safely carry. Your lash artist may adjust the length or thickness at the appointment. That's normal, and a saved look with its lash map makes the adjustment easy to talk about.</p>`,
    cta: {
      h: "Open the free eyelash salon simulator",
      p: `See ${LASH_STYLES.length} lash styles on your own selfie, in real millimetres. Free, no sign-up, and your photo never leaves your phone.`,
      btn: "Open the lash simulator",
    },
    faqs: [
      {
        q: "What is an eyelash salon simulator?",
        a: "An eyelash salon simulator lets you play the lash artist: choose a lash set, map the lengths, pick the curl and thickness and see the result. Lash Try-On does this for free on your own selfie, using real lash maps in millimetres.",
      },
      {
        q: "Is this a lash salon game?",
        a: "No. Lash salon games use cartoon faces. Lash Try-On is a real-life simulator: you build the set on your own photo with the measurements lash artists use, so you can book the look you made.",
      },
      {
        q: "What is an eyelash simulator?",
        a: "An eyelash simulator is a tool that adds lash extensions to a photo of your face, so you can preview styles such as natural, cat eye or volume on your own eyes before you book.",
      },
      {
        q: "Is there a free eyelash extension simulator online?",
        a: "Yes. Lash Try-On is free and runs in your browser. You can try 13 styles, change the lash map in millimetres and save your look, with no sign-up.",
      },
      {
        q: "How accurate are eyelash simulators?",
        a: "Filters and AI images give a rough idea. A measured simulator that sizes lashes in mm from your iris and maps them at the inner corner, iris, pupil and outer corner is much closer to what a lash artist applies, though your artist will still fit the set to your natural lashes.",
      },
      {
        q: "Can an eyelash simulator show a lash lift?",
        a: "Lash Try-On includes a Lash Lift style, which shows your own lashes lifted with a strong curl and tinted, so you can compare it with extensions.",
      },
      {
        q: "Do lash artists use eyelash simulators?",
        a: "Some do, for consultations. Clients try styles on their own eyes before the appointment and bring or send the look with its lash map. Salons can also have their own branded version of Lash Try-On.",
      },
    ],
    related: [
      ["/blog/best-virtual-lash-try-on/", "Best virtual lash try-on apps and websites, compared"],
      ["/blog/how-to-try-on-lash-extensions-online/", "How to try on lash extensions online"],
      ["/blog/wispy-lash-map/", "Wispy lash map: lengths and spikes in mm"],
      ["/lash-map-guide/", "Lash maps by eye shape, in mm"],
      ["/lash-try-on-for-salons/", "Lash try-on for lash salons"],
    ],
  },
];

// ---------- Page shell ----------

function head({ title, description, url, ogType, ogTitle, jsonLd }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<link rel="canonical" href="${url}" />
<meta name="theme-color" content="#faf6f2" />
<meta property="og:type" content="${ogType}" />
<meta property="og:site_name" content="Lash Try-On" />
<meta property="og:url" content="${url}" />
<meta property="og:title" content="${esc(ogTitle)}" />
<meta property="og:description" content="${esc(description)}" />
<meta property="og:image" content="${SITE}/og-image.png" />
<meta property="og:image:width" content="1200" />
<meta property="og:image:height" content="630" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${esc(ogTitle)}" />
<meta name="twitter:description" content="${esc(description)}" />
<meta name="twitter:image" content="${SITE}/og-image.png" />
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
</head>`;
}


function postPage(p) {
  const url = `${SITE}/blog/${p.slug}/`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#post`,
        headline: p.title,
        description: p.description,
        url,
        mainEntityOfPage: url,
        inLanguage: "en",
        datePublished: p.published,
        dateModified: p.updated,
        image: `${SITE}/og-image.png`,
        author: AUTHOR,
        publisher: PUBLISHER,
        isPartOf: { "@type": "Blog", "@id": `${SITE}/blog/#blog`, name: "Lash Try-On blog", url: `${SITE}/blog/` },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Lash Try-On", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog/` },
          { "@type": "ListItem", position: 3, name: p.title, item: url },
        ],
      },
      {
        "@type": "FAQPage",
        mainEntity: p.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  };
  return `${head({ title: p.seoTitle, description: p.description, url, ogType: "article", ogTitle: p.ogTitle, jsonLd })}
<body>
${siteHeader("blog")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / <a href="/blog/">Blog</a> / ${esc(p.title)}</nav>
<main id="content">
<article>
<p class="eyebrow">Lash Try-On blog</p>
<h1>${esc(p.title)}</h1>
<p class="lead">${esc(p.lead)}</p>
${byline(`Published ${niceDate(p.published)}${p.updated !== p.published ? ` · Updated ${niceDate(p.updated)}` : ""}`)}

<section class="panel" aria-label="Short answer">
${p.answer}
</section>

<nav class="toc" aria-labelledby="toc-h"><strong id="toc-h">In this guide</strong>
<ol>${p.toc.map(([id, t]) => `<li><a href="#${id}">${esc(t)}</a></li>`).join("")}</ol>
</nav>
${p.body()}

<section class="cta" aria-labelledby="cta-h">
<h2 id="cta-h">${esc(p.cta.h)}</h2>
<p>${esc(p.cta.p)}</p>
<a class="btn" href="${p.cta.href || (p.cta.style ? `/?style=${p.cta.style}` : "/")}">${esc(p.cta.btn)}</a>
</section>

<section class="faq" aria-labelledby="faq-h">
<h2 id="faq-h">Questions</h2>
<dl>
${p.faqs.map((f) => `<dt>${esc(f.q)}</dt><dd>${esc(f.a)}</dd>`).join("\n")}
</dl>
</section>

${p.howMade || howMade()}

<section aria-labelledby="related-h">
<h2 id="related-h">Keep reading</h2>
<ul class="related">${p.related.map(([href, t]) => `<li><a href="${href}">${esc(t)}</a></li>`).join("")}</ul>
</section>
</article>
</main>
</div>
${siteFooter()}
</body>
</html>
`;
}

function indexPage() {
  const url = `${SITE}/blog/`;
  const title = "Lash Extension Guides and Tips | Lash Try-On Blog";
  const description =
    "Guides for choosing lash extensions: how to try on lashes online, cat eye and wispy lash maps in mm, realistic eyelash simulators and lash types explained.";
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Blog",
        "@id": `${url}#blog`,
        name: "Lash Try-On blog",
        description,
        url,
        inLanguage: "en",
        publisher: PUBLISHER,
        blogPost: POSTS.map((p) => ({
          "@type": "BlogPosting",
          headline: p.title,
          url: `${SITE}/blog/${p.slug}/`,
          datePublished: p.published,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Lash Try-On", item: `${SITE}/` },
          { "@type": "ListItem", position: 2, name: "Blog", item: url },
        ],
      },
    ],
  };
  return `${head({ title, description, url, ogType: "website", ogTitle: "Lash Try-On blog", jsonLd })}
<body>
${siteHeader("blog")}
<div class="wrap">
<nav class="crumbs" aria-label="Breadcrumb"><a href="/">Lash Try-On</a> / Blog</nav>
<main id="content">
<p class="eyebrow">Lash Try-On blog</p>
<h1>Lash extension guides</h1>
<p class="lead">Practical guides for choosing lash extensions you'll love: how to preview styles on your own eyes, what the numbers on a lash map mean, and what to take to your lash artist.</p>
<ul class="posts">
${POSTS.map(
  (p) => `<li><h2><a href="/blog/${p.slug}/">${esc(p.title)}</a></h2><p>${esc(p.description)}</p><p class="updated">${niceDate(p.published)}</p></li>`,
).join("\n")}
<li><h2><a href="/lash-map-guide/">Lash maps by eye shape</a></h2><p>Starting lash maps in mm for almond, round, hooded, downturned, upturned and monolid eyes, with the curl to ask for.</p></li>
<li><h2><a href="/classic-vs-hybrid-vs-volume-lashes/">Classic vs hybrid vs volume lashes</a></h2><p>What changes between lash types, and what 2D, 3D and 5D mean.</p></li>
</ul>
</main>
</div>
${siteFooter()}
</body>
</html>
`;
}

function write(rel, html) {
  const out = join(root, "public", rel, "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, html);
  console.log(`Wrote ${out} (${html.length} bytes)`);
}

write("blog", indexPage());
for (const p of POSTS) write(join("blog", p.slug), postPage(p));
