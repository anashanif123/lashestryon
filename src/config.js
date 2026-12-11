// App settings. Defaults below; each salon can override them in two ways:
//
// 1. A salon file: public/salons/<id>.json, opened with ?s=<id>
//    e.g. https://your-site.vercel.app/?s=hi-lash
//    Best for salons with before/after photos and reviews (see public/salons/README.md).
// 2. Link settings, e.g.
//    https://your-site.vercel.app/?salon=Hi-Lash%20Lounge&book=https://acuity.../&accent=8c3b5e
//    &styles=natural,cat-eye,volume&style=volume&wa=6421000000&email=hello@salon.com&embed=1
//    Link settings win over the salon file. ?setup=1 opens a page that builds this link.
//
// salon   name shown in the header and on saved images
// book    booking link for the "Book" button (the style is added as ?style=...)
// accent  brand colour as a hex code without #
// styles  only show these style ids (comma separated)
// style   style selected at the start
// wa      salon WhatsApp number with country code, digits only (for "Send my look")
// email   salon email (for "Send my look")
// embed   1 = compact header, for placing the page inside a salon's website (iframe)
// demo    1 = sample banner for outreach
// setup   1 = the link builder page for salons
//
// The salon values are `let` exports on purpose: main.jsx awaits loadSalonFile() before the app
// renders, and ES modules hand the updated values to every file that imports them.

const params = new URLSearchParams(typeof window !== "undefined" ? window.location.search : "");
const safeUrl = (value) => {
  try {
    const u = new URL(value);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
};
// Relative image paths in a salon file are served by this site (e.g. "salons/hi-lash/1-after.jpg").
const safeImage = (value) => {
  if (typeof value !== "string" || !value) return null;
  if (/^https?:\/\//i.test(value)) return safeUrl(value);
  if (/^[\w./-]+$/.test(value) && !value.includes("..")) return value.replace(/^\/+/, "");
  return null;
};
const hex = (value) => (/^#?[0-9a-f]{6}$/i.test(value || "") ? `#${String(value).replace("#", "")}` : null);
const digits = (value) => {
  const d = String(value || "").replace(/[^\d]/g, "");
  return d.length >= 7 && d.length <= 15 ? d : null;
};
const email = (value) => {
  const v = String(value || "").trim();
  return /^[^\s@<>"'?&]+@[^\s@<>"'?&]+\.[a-z]{2,}$/i.test(v) && v.length <= 120 ? v : null;
};
const text = (value, max) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const list = (value) =>
  (Array.isArray(value) ? value : String(value || "").split(","))
    .map((s) => String(s).trim())
    .filter(Boolean);

export const SALON_ID = /^[a-z0-9-]{1,40}$/i.test(params.get("s") || "") ? params.get("s").toLowerCase() : null;
export const SETUP = params.get("setup") === "1";

export let SALON_NAME = "Lash Try-On";
export let BOOKING_URL = null; // no button when not set
export let ACCENT = null;
export let ONLY_STYLES = [];
export let START_STYLE = null;
export let SALON_WHATSAPP = null; // digits with country code
export let SALON_EMAIL = null;
// Before/after photos [{ before, after, caption }] and reviews [{ name, text }], from a salon file.
// Only real photos and reviews, shared with the client's permission.
export let GALLERY = [];
export let REVIEWS = [];
export const EMBED = params.get("embed") === "1";
// demo=1 shows a small banner saying this page is a sample made for the salon (used in outreach).
export const DEMO = params.get("demo") === "1";
// Contact for the demo banner.
export const DEMO_CONTACT = "anashanifdev@gmail.com";

function apply(data) {
  if (data.salon !== undefined) SALON_NAME = text(data.salon, 60) || "Lash Try-On";
  if (data.book !== undefined) BOOKING_URL = safeUrl(data.book || "") || null;
  if (data.accent !== undefined) ACCENT = hex(data.accent);
  if (data.styles !== undefined) ONLY_STYLES = list(data.styles);
  if (data.style !== undefined) START_STYLE = text(data.style, 40) || null;
  if (data.wa !== undefined) SALON_WHATSAPP = digits(data.wa);
  if (data.email !== undefined) SALON_EMAIL = email(data.email);
  if (Array.isArray(data.gallery)) {
    GALLERY = data.gallery
      .map((g) => ({ before: safeImage(g?.before), after: safeImage(g?.after), caption: text(g?.caption, 120) }))
      .filter((g) => g.after)
      .slice(0, 12);
  }
  if (Array.isArray(data.reviews)) {
    REVIEWS = data.reviews
      .map((r) => ({ name: text(r?.name, 40), text: text(r?.text, 400) }))
      .filter((r) => r.text)
      .slice(0, 12);
  }
}

function linkSettings() {
  const out = {};
  for (const key of ["salon", "book", "accent", "styles", "style", "wa", "email"]) {
    if (params.has(key)) out[key] = params.get(key);
  }
  return out;
}

apply(linkSettings());

/** Reads public/salons/<id>.json when the link has ?s=<id>. Link settings still win. */
export async function loadSalonFile() {
  if (!SALON_ID) return;
  try {
    const res = await fetch(new URL(`salons/${SALON_ID}.json`, document.baseURI), { cache: "no-cache" });
    if (!res.ok) return;
    const data = await res.json();
    if (data && typeof data === "object") apply(data);
    apply(linkSettings());
  } catch {
    // No salon file: the defaults and link settings are used.
  }
}

// MediaPipe files. The version must match "@mediapipe/tasks-vision" in package.json.
export const MEDIAPIPE_VERSION = "0.10.21";

// `npm run build:selfhost` (what Vercel runs, see vercel.json) serves the files from this site
// (public/mediapipe). The public CDNs stay as a fallback, so the try-on still loads when a file is
// missing on one side or a CDN is blocked on the client's network.
const SELF_HOST = import.meta.env.VITE_SELF_HOST_MEDIAPIPE === "1";
const here = (path) => new URL(path, document.baseURI).href;
// Some hosts only serve common file types; VITE_MODEL_B64=1 loads a base64 text copy of the model.
const MODEL_B64 = import.meta.env.VITE_MODEL_B64 === "1";

export const WASM_URLS = [
  ...(SELF_HOST ? [here("mediapipe/wasm")] : []),
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
];
export const MODEL_URLS = [
  ...(SELF_HOST ? [here(MODEL_B64 ? "mediapipe/face_landmarker.b64.txt" : "mediapipe/face_landmarker.task")] : []),
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
];

// Largest side of an uploaded photo, in pixels. Bigger photos are scaled down
// so drawing stays fast on phones.
export const MAX_PHOTO_SIDE = 1600;
