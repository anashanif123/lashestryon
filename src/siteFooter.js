// One footer for every page of lashtryon.com: the try-on (React) renders this HTML, and the static
// pages (guides, blog, salons, About) get the same HTML from scripts/site-chrome.mjs. Its styles
// live in src/site-footer.css and are shared the same way, so the footer looks the same everywhere.

export const FOOTER_EMAIL = "anashanifdev@gmail.com";

const MARK = `<img src="/brand/eye-mark.png" alt="" width="44" height="44" decoding="async">`;

const ARROW = `<svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><path d="M4 10h11m-4.5-4.5L15 10l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

const COLUMNS = [
  [
    "Guides",
    [
      ["/lash-map-guide/", "Lash maps by eye shape"],
      ["/classic-vs-hybrid-vs-volume-lashes/", "Classic vs hybrid vs volume"],
      ["/blog/how-to-try-on-lash-extensions-online/", "Try on lashes online"],
      ["/blog/eyelash-extension-simulator/", "Eyelash simulator guide"],
    ],
  ],
  [
    "For salons",
    [
      ["/lash-try-on-for-salons/", "Lash try-on for salons"],
      ["/?s=example", "See a sample salon"],
      ["/#contact", "Get it for your salon", true],
    ],
  ],
  [
    "Lash Try-On",
    [
      ["/", "Try on your selfie"],
      ["/blog/", "Blog"],
      ["/about/", "About"],
      ["/#contact", "Contact", true],
    ],
  ],
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const link = ([href, label, contact]) => `<li><a href="${href}"${contact ? " data-contact" : ""}>${label}</a></li>`;

// name: the salon's name on a salon's own try-on; those get the short footer with no site links.
export function footerHTML({ name = "Lash Try-On", year = 2026 } = {}) {
  const main = name === "Lash Try-On";
  const cols = main
    ? `<nav class="lt-foot-cols" aria-label="Footer">${COLUMNS.map(
        ([title, links]) => `<div class="lt-foot-col"><p class="lt-foot-h">${title}</p><ul>${links.map(link).join("")}</ul></div>`
      ).join("")}</nav>`
    : "";
  return `<div class="lt-foot-in">
<div class="lt-foot-top${main ? "" : " is-short"}">
<div class="lt-foot-brand">
<a class="lt-foot-logo" href="${main ? "/" : "#top"}"${main ? "" : " data-top"}><span class="lt-foot-mark">${MARK}</span><span>${esc(name)}</span></a>
<p class="lt-foot-text">${
    main
      ? "Try lash extension styles on your own selfie, with real lash maps in mm. Free, and your photo never leaves your device."
      : "Try lash styles on your own selfie before your appointment. Your photo never leaves your device."
  }</p>
<a class="lt-foot-btn" href="${main ? "/" : "#top"}"${main ? "" : " data-top"}>Try lashes on your selfie ${ARROW}</a>
</div>
${cols}
</div>
<div class="lt-foot-base">
<span>© ${year} ${esc(name)}</span>
<span>Your photo is processed on your device and never uploaded.</span>
<span><a href="/#contact" data-contact>Send us a message</a> or <a href="mailto:${FOOTER_EMAIL}?subject=Lash%20Try-On">${FOOTER_EMAIL}</a></span>
</div>
${main ? `<p class="lt-foot-word" aria-hidden="true">Lash Try-On</p>` : ""}
</div>`;
}
