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


// A map with the outer corner brought well down (2 mm under the point before it), for eyes
// whose outer corner already slopes down.
const dropOuter = (map) => {
  const out = [...map];
  out[4] = Math.min(out[4], out[3] - 2);
  return out;
};

// What each style does on round eyes: length at the outer corner draws the eye outwards,
// length at the centre makes it rounder, and a strong D curl lifts straight up.
function roundVerdict(s) {
  if (s.id === "lash-lift") return ["Works", "Lifts your own lashes from the root with no added length, so the shape of your eye stays as it is."];
  const z = peakZone(s.map);
  const curl = s.curl === "D" ? " Ask for a C curl: a D curl lifts straight up and adds to the round look." : "";
  if (z <= 2) return ["Makes it rounder", `Longest at the ${ZONES[z].label.toLowerCase()}, so round eyes look rounder still. Fine if that is the look you want.${curl}`];
  if (z === 3) return ["Good fit", `Peaks where the iris ends, which pulls the eye outwards without a heavy corner.${curl}`];
  return ["Good fit", `Longest at the outer corner, so it draws the eye outwards and makes it look longer.${curl}`];
}

// What each style does on downturned eyes: the outer corner already slopes down, so a long
// outer corner pulls it further down. Lift at the centre or the iris end works best.
function downturnedVerdict(s) {
  if (s.id === "lash-lift") return ["Works", "Curls your own lashes up from the root, which lifts the outer lashes too."];
  const z = peakZone(s.map);
  if (z <= 2) return ["Good fit", `Longest at the ${ZONES[z].label.toLowerCase()}, so it lifts the middle of the eye.`];
  if (z === 3) return ["Good fit", `Peaks where the iris ends, then drops to ${s.map[4]} mm at the corner.`];
  return ["Shorten the corner", `Longest at the outer corner, which pulls the eye further down. Ask for ${mmList(dropOuter(s.map))} mm instead.`];
}

// What each style does on monolid eyes: the map works as it is, but the curl has to change,
// because a C curl often looks straight against a lid with no crease.
function monolidVerdict(s) {
  if (s.id === "lash-lift") return "Curls your own lashes up from the root with no extensions. A good way to find out how much lift you like.";
  const z = peakZone(s.map);
  const what = z <= 2 ? "Opens the eye at the centre." : z === 3 ? "Lifts where the iris ends." : "Draws the eye outwards for a longer look.";
  return `${what} Ask for an L or M curl instead of ${s.curl}.`;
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
<p>Many almond eyes have a second trait that changes the map. <strong>Hooded almond eyes:</strong> keep the longest lashes nearer the centre and use an L or M curl, as in the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>. <strong>Downturned almond eyes:</strong> keep the outer corner shorter than the point before it, so a squirrel map works better than a cat eye. See the <a href="/lash-map-for-downturned-eyes/">lash map for downturned eyes</a>. <strong>Upturned almond eyes:</strong> you already have lift, so a natural or doll eye map keeps it balanced.</p>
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
  {
    slug: "lash-map-for-round-eyes",
    shape: "round",
    updated: "2026-12-23",
    title: "Lash Map for Round Eyes: Squirrel and Cat Eye Maps in mm",
    h1: "Lash map for round eyes",
    ogTitle: "Lash map for round eyes, in mm",
    description:
      "Lash maps in mm for round eyes: squirrel, cat eye and natural, with the curl to ask for and the maps that make round eyes look rounder. Try them on your selfie.",
    answer: () => {
      const q = style("squirrel");
      const c = style("cat-eye");
      return `For round eyes, start with a <strong>squirrel map: ${mmList(q.map)} mm</strong>, inner corner to outer corner, in a <strong>${q.curl} curl</strong>. It peaks where the iris ends and pulls the eye outwards without a heavy corner. For more stretch, a <strong>cat eye map: ${mmList(c.map)} mm</strong> is longest at the outer corner. Skip maps that are longest at the pupil, which make round eyes look rounder.`;
    },
    lead: "Round eyes show white above or below the iris, so lashes that are longest at the centre make them look even rounder. Moving the length outwards makes them look longer and more almond shaped.",
    cards: () => [
      { s: style("squirrel"), note: "The balanced start: lift at the iris end, a shorter corner." },
      { s: style("cat-eye"), note: "Longest at the outer corner, for the most outward stretch." },
      { s: style("natural"), note: "Soft and everyday, still peaking past the iris." },
    ],
    extra: () => {
      const d = style("doll-eye");
      const q = style("squirrel");
      return `<section class="panel" aria-labelledby="doll-h">
<h2 id="doll-h">Why not a doll eye on round eyes?</h2>
<p>A doll eye map, ${mmList(d.map)} mm, is longest at the pupil. On round eyes that adds height right where the eye is already tallest, so it can look surprised rather than lifted. If you love the doll look, keep it soft: drop the pupil a millimetre and ask for a C curl rather than ${esc(d.curl)}.</p>
</section>
<section class="panel" aria-labelledby="mixed-h">
<h2 id="mixed-h">Round eyes that are also hooded or downturned</h2>
<p><strong>Round and hooded:</strong> keep the length at the iris end rather than the very corner, and use an L or M curl so the fold doesn't hide the lashes. See the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>. <strong>Round and downturned:</strong> the squirrel map, ${mmList(q.map)} mm, works well because it lifts at the iris end and drops before the corner. Avoid a long cat eye corner, which pulls a downturned eye further down. See the <a href="/lash-map-for-downturned-eyes/">lash map for downturned eyes</a>.</p>
<p>Doing clusters at home? The same five lengths work as five segments, inner corner to outer corner.</p>
</section>`;
    },
    tableTitle: "Every style on round eyes",
    tableHead: ["Style", "Map", "On round eyes"],
    row: (s) => {
      const [v, why] = roundVerdict(s);
      return `<td><strong>${esc(v)}.</strong> ${esc(why)}</td>`;
    },
    cta: { h: "See these maps on your own round eyes", p: "Upload a selfie and try the squirrel, cat eye and natural maps on your own eyes, then fine-tune each length. It's free, and your photo never leaves your phone.", btn: "Try the squirrel map", style: "squirrel" },
    faqs: () => {
      const q = style("squirrel");
      const c = style("cat-eye");
      const d = style("doll-eye");
      return [
        { q: "What is the best lash map for round eyes?", a: `A squirrel map, ${mmList(q.map)} mm from the inner corner to the outer corner, is a balanced start. It peaks where the iris ends and pulls the eye outwards. A cat eye map, ${mmList(c.map)} mm, stretches it further.` },
        { q: "What lash map makes round eyes look less round?", a: "One that puts the longest lashes past the iris, towards the outer corner: squirrel, cat eye or fox eye. The length draws the eye outwards, so it reads as longer and more almond shaped." },
        { q: "Are doll eye lashes good for round eyes?", a: `They make round eyes look rounder, because a doll eye map, ${mmList(d.map)} mm, is longest at the pupil. That can look wide-eyed and sweet or a little surprised. If you want the eye to look longer, choose a squirrel or cat eye map instead.` },
        { q: "What curl is best for round eyes?", a: "Usually C. It lifts the lashes without pointing them straight up. A D curl adds lift at the centre and can make round eyes look rounder. If your eyes are also hooded, an L or M curl lifts the lashes out from under the fold." },
        { q: "How can I see a lash map on my round eyes before booking?", a: "Upload a selfie to Lash Try-On, pick a style and adjust the lengths. It draws the map on your own eye, scaled to your iris, so 10 mm looks like 10 mm, and you can send the look to your lash artist." },
      ];
    },
    note: "These maps are starting points for round eyes. Your lash artist will fit them to your natural lashes.",
  },
  {
    slug: "lash-map-for-downturned-eyes",
    shape: "downturned",
    updated: "2026-12-23",
    title: "Lash Map for Downturned Eyes: Lift Without Dragging, in mm",
    h1: "Lash map for downturned eyes",
    ogTitle: "Lash map for downturned eyes, in mm",
    description:
      "Lash maps in mm for downturned eyes: doll eye, squirrel and open eye, the curl that lifts, and how to shorten a cat eye corner so it doesn't drag the eye down.",
    answer: () => {
      const d = style("doll-eye");
      const q = style("squirrel");
      return `For downturned eyes, put the length in the middle and keep the outer corner short. Start with a <strong>doll eye map: ${mmList(d.map)} mm</strong>, inner corner to outer corner, in a <strong>${d.curl} curl</strong>, or a <strong>squirrel map: ${mmList(q.map)} mm</strong> for lift at the outer third. The last point should always be shorter than the one before it, so the lashes don't pull the corner further down.`;
    },
    lead: "When the outer corner sits lower than the inner corner, long outer lashes follow that slope and make it steeper. Lifting the centre and keeping the corner short does the opposite.",
    cards: () => {
      const cat = style("cat-eye");
      return [
        { s: style("doll-eye"), note: "Longest at the pupil, for an open, lifted centre." },
        { s: style("squirrel"), note: "Lift where the iris ends, then a shorter corner." },
        {
          s: { ...cat, name: "Lifted cat eye", map: dropOuter(cat.map), curl: "CC" },
          spec: `${mmList(dropOuter(cat.map))} mm · CC or D curl`,
          note: `A cat eye with the corner brought down from ${cat.map[4]} mm, so it lifts instead of dragging. In the try-on, pick Cat Eye and shorten the outer corner.`,
        },
      ];
    },
    extra: () => {
      const curlRows = ["C", "CC", "D", "L", "M"]
        .map((id) => `<tr><th scope="row">${id}</th><td>${esc(CURLS[id].note)}.</td><td>${id === "CC" || id === "D" ? "Good: lifts the outer lashes up" : id === "C" ? "Fine if your own lashes already point up" : "Best if your lids are also hooded"}</td></tr>`)
        .join("");
      return `<section class="panel" aria-labelledby="curl-h">
<h2 id="curl-h">Which curl for downturned eyes?</h2>
<p>Natural lashes at a downturned outer corner often point down a little too. A stronger curl turns them up, so the corner looks lifted.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Curl</th><th scope="col">Shape</th><th scope="col">On downturned eyes</th></tr></thead>
<tbody>${curlRows}</tbody>
</table></div>
</section>
<section class="panel" aria-labelledby="mixed-h">
<h2 id="mixed-h">Downturned and hooded, downturned almond</h2>
<p><strong>Downturned and hooded:</strong> keep the longest lashes at the pupil and switch to an L or M curl, as in the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a>. <strong>Downturned almond:</strong> a squirrel map keeps the almond lift without a long corner. See the <a href="/lash-map-for-almond-eyes/">lash map for almond eyes</a>.</p>
<p>Doing clusters at home? The same five lengths work as five segments, inner corner to outer corner. Keep the last segment the shortest of the outer three.</p>
</section>`;
    },
    tableTitle: "Every style on downturned eyes",
    tableHead: ["Style", "Map", "On downturned eyes"],
    row: (s) => {
      const [v, why] = downturnedVerdict(s);
      return `<td><strong>${esc(v)}.</strong> ${esc(why)}</td>`;
    },
    cta: { h: "See these maps on your own downturned eyes", p: "Upload a selfie and try the doll eye and squirrel maps on your own eyes, then shorten the outer corner of any style. It's free, and your photo never leaves your phone.", btn: "Try the doll eye map", style: "doll-eye" },
    faqs: () => {
      const d = style("doll-eye");
      const q = style("squirrel");
      const c = style("cat-eye");
      return [
        { q: "What is the best lash map for downturned eyes?", a: `A doll eye map, ${mmList(d.map)} mm from the inner corner to the outer corner, or a squirrel map, ${mmList(q.map)} mm. Both lift the middle or the outer third of the eye and keep the last point shorter, so the corner isn't pulled down.` },
        { q: "Can I get cat eye lashes with downturned eyes?", a: `Yes, with a shorter corner. A standard cat eye, ${mmList(c.map)} mm, is longest at the very end and exaggerates the slope. Bring the last point down, for example ${mmList(dropOuter(c.map))} mm, and use a CC or D curl so the outer lashes lift.` },
        { q: "What curl is best for downturned eyes?", a: "CC or D. Both turn the outer lashes up more than a C curl, which helps lift the corner. If your lids are also hooded, an L or M curl lifts the lashes out from under the fold." },
        { q: "What lashes should I avoid with downturned eyes?", a: "Maps that are longest at the outer corner, like a standard cat eye or fox eye, and heavy fans right at the corner. They follow the downward slope and make it steeper." },
        { q: "How can I see a lash map on my downturned eyes before booking?", a: "Upload a selfie to Lash Try-On, pick a style and adjust the lengths and curl. It draws the map on your own eye, scaled to your iris, so you can see the corner lift before you show your lash artist." },
      ];
    },
    note: "These maps are starting points for downturned eyes. Your lash artist will fit them to your natural lashes.",
  },
  {
    slug: "lash-map-for-monolid-eyes",
    shape: "monolid",
    updated: "2026-12-23",
    title: "Lash Map for Monolid Eyes: Maps in mm and the Right Curl",
    h1: "Lash map for monolid eyes",
    ogTitle: "Lash map for monolid eyes, in mm",
    description:
      "Lash maps in mm for monolid eyes: natural, open eye and doll eye, and why an L or M curl matters more than length. See all 13 styles on monolids.",
    answer: () => {
      const n = style("natural");
      const o = style("open-eye");
      return `For monolid eyes, the curl matters more than the map. Ask for an <strong>L or M curl</strong>, then start with a <strong>natural map: ${mmList(n.map)} mm</strong>, inner corner to outer corner, or an <strong>open eye map: ${mmList(o.map)} mm</strong> for more lift at the centre. With a C curl, lashes on a lid with no crease often look straight or point down.`;
    },
    lead: "With no crease between the lid and the brow bone, natural lashes often grow straight out or slightly down. A curl with a flat base and a sharp lift carries them up and away from the lid, and then almost any map can work.",
    cards: () => [
      { s: { ...style("natural"), curl: "L" }, spec: `${mmList(style("natural").map)} mm · L or M curl`, note: "Soft and everyday, peaking just past the iris." },
      { s: { ...style("open-eye"), curl: "L" }, spec: `${mmList(style("open-eye").map)} mm · L or M curl`, note: "More lift at the pupil, for a wider, brighter eye." },
      { s: { ...style("doll-eye"), curl: "L" }, spec: `${mmList(style("doll-eye").map)} mm · L or M curl`, note: "The most lift at the centre, for a rounder look." },
    ],
    extra: () => {
      const curlRows = ["J", "B", "C", "CC", "D", "L", "M"]
        .map((id) => `<tr><th scope="row">${id}</th><td>${esc(CURLS[id].note)}.</td><td>${id === "L" || id === "M" ? "Best for monolids" : id === "D" || id === "CC" ? "Can work if your own lashes already lift a little" : "Often looks straight or vanishes against the lid"}</td></tr>`)
        .join("");
      return `<section class="panel" aria-labelledby="curl-h">
<h2 id="curl-h">Which curl for monolid eyes?</h2>
<p>An L curl runs flat for the first part of the lash, then turns up sharply, so it clears the lid before it lifts. An M curl is similar with a shorter flat part and a softer lift.</p>
<div class="table-scroll"><table>
<thead><tr><th scope="col">Curl</th><th scope="col">Shape</th><th scope="col">On monolid eyes</th></tr></thead>
<tbody>${curlRows}</tbody>
</table></div>
</section>
<section class="panel" aria-labelledby="fold-h">
<h2 id="fold-h">Monolid, inner fold or hooded?</h2>
<p>A true monolid has no crease at all. Some eyes have a crease that is hidden at the inner corner or under a fold of skin, which is closer to a hooded eye. If you can see a crease when you look down but not when you look straight ahead, the <a href="/lash-map-for-hooded-eyes/">lash map for hooded eyes</a> fits better. Both use L or M curls.</p>
<p>Doing clusters at home? The same five lengths work as five segments, inner corner to outer corner.</p>
</section>`;
    },
    tableTitle: "Every style on monolid eyes",
    tableHead: ["Style", "Map", "On monolid eyes"],
    row: (s) => `<td>${esc(monolidVerdict(s))}</td>`,
    cta: { h: "See these maps on your own monolid eyes", p: "Upload a selfie, switch the curl to L or M and try every map here on your own eyes. It's free, and your photo never leaves your phone.", btn: "Try the natural map", style: "natural" },
    faqs: () => {
      const n = style("natural");
      const o = style("open-eye");
      return [
        { q: "What is the best lash map for monolid eyes?", a: `A natural map, ${mmList(n.map)} mm from the inner corner to the outer corner, or an open eye map, ${mmList(o.map)} mm, both in an L or M curl. The curl does most of the work on a monolid, so choose the map by the look you want.` },
        { q: "Can you get lash extensions with monolids?", a: "Yes. The usual change is the curl: an L or M curl lifts the lashes away from the lid, where a C curl often looks straight. Your lash artist will also match the length and weight to your natural lashes." },
        { q: "Is L curl or C curl better for monolids?", a: "L or M for most monolids. Their flat base clears the lid before the lash lifts. A C curl starts curving at once and often looks straight on a lid with no crease. CC or D can work if your own lashes already lift a little." },
        { q: "Do cat eye lashes work on monolid eyes?", a: `They can, in an L or M curl. A cat eye map, ${mmList(style("cat-eye").map)} mm, draws the eye outwards. Without the lifting curl, long outer lashes on a monolid can look flat or point down.` },
        { q: "How can I see a lash map on my monolid eyes before booking?", a: "Upload a selfie to Lash Try-On, pick a style, switch the curl to L or M and adjust the lengths. It draws the map on your own eye, scaled to your iris, so you can show your lash artist exactly what you want." },
      ];
    },
    note: "These maps are starting points for monolid eyes. Your lash artist will fit them to your natural lashes.",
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
<p class="related">More maps: <a href="/lash-map-guide/">Lash maps for every eye shape</a> · ${others.join(" · ")} · <a href="/lash-extension-styles/">All lash extension styles</a> · <a href="/blog/cat-eye-lash-map/">Cat eye lash map</a> · <a href="/blog/doll-eye-lash-map/">Doll eye lash map</a> · <a href="/blog/squirrel-lash-map/">Squirrel lash map</a> · <a href="/blog/wispy-lash-map/">Wispy lash map</a> · <a href="/blog/hybrid-lash-map/">Hybrid lash map</a></p>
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

