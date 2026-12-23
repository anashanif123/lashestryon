// Shared by the lash map guide and the eye shape pages: the lash map drawing, the eye shape
// data and the light guide styles. Lengths and curls come from src/lib/lashStyles.js.
import { LASH_STYLES } from "../src/lib/lashStyles.js";

export const style = (id) => {
  const s = LASH_STYLES.find((x) => x.id === id);
  if (!s) throw new Error(`Unknown style ${id}`);
  return s;
};
export const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const mmList = (map) => map.map((m) => +m.toFixed(1)).join("-");

// A small drawing of a lash map: the lid line and one lash at each of the 5 mapping points,
// drawn to scale with its length in mm. Positions along the lid match the app's own anchors.
export function mapSvg(map, curl, label) {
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
export const SHAPES = [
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


export const GUIDE_CSS = `:root{--bg:#faf6f2;--panel:#fffdfb;--ink:#1f1418;--ink-soft:#3d2d33;--muted:#6f5d64;--line:#eadfd8;--accent:#8c3b5e;--accent-soft:#f4e6ec;--gold:#b08a5a;--display:"Cormorant Garamond",Georgia,serif;--body:"Manrope","Helvetica Neue",Arial,sans-serif}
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
svg[role="img"]{overflow:visible}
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
.more-maps{margin:14px 0 0;font-weight:600}
footer{padding:26px 0 40px;color:var(--muted);font-size:.88rem;border-top:1px solid var(--line);margin-top:30px}`;
