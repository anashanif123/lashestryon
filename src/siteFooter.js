// One footer for every page of lashtryon.com: the try-on (React) renders this HTML, and the static
// pages (guides, blog, salons, About) get the same HTML from scripts/site-chrome.mjs. Its styles
// live in src/site-footer.css and are shared the same way, so the footer looks the same everywhere.

export const FOOTER_EMAIL = "anashanifdev@gmail.com";

const MARK = `<svg viewBox="0 0 40 40" width="26" height="26" aria-hidden="true"><path fill="currentColor" d="M5.21 16.22 4.93 16.43 4.64 16.62 4.37 16.80 4.09 16.97 3.83 17.12 3.57 17.26 3.32 17.37 3.07 17.46 2.84 17.53 2.61 17.58 2.38 17.60 2.20 17.60 2.41 17.71 2.65 17.78 2.91 17.81 3.19 17.82 3.48 17.79 3.79 17.74 4.11 17.67 4.43 17.58 4.76 17.47 5.10 17.34 5.44 17.20ZM6.66 17.45 6.37 17.74 6.09 18.02 5.81 18.27 5.54 18.51 5.28 18.72 5.02 18.90 4.77 19.06 4.54 19.18 4.30 19.28 4.08 19.34 3.86 19.36 3.68 19.35 3.89 19.45 4.13 19.50 4.40 19.51 4.68 19.48 4.98 19.40 5.30 19.29 5.62 19.14 5.95 18.97 6.28 18.77 6.62 18.55 6.96 18.31ZM7.87 18.22 7.59 18.61 7.32 18.98 7.05 19.31 6.79 19.62 6.54 19.90 6.29 20.14 6.06 20.34 5.84 20.51 5.63 20.63 5.42 20.70 5.22 20.74 5.04 20.72 5.24 20.83 5.48 20.88 5.75 20.87 6.04 20.80 6.34 20.68 6.65 20.51 6.98 20.30 7.30 20.05 7.64 19.76 7.98 19.45 8.33 19.11ZM9.45 19.00 9.21 19.51 8.97 19.98 8.74 20.42 8.52 20.83 8.31 21.19 8.10 21.50 7.91 21.76 7.73 21.97 7.57 22.12 7.41 22.21 7.24 22.26 7.09 22.24 7.26 22.36 7.48 22.40 7.74 22.36 8.00 22.24 8.28 22.05 8.57 21.81 8.86 21.51 9.16 21.16 9.47 20.77 9.78 20.35 10.10 19.88ZM11.27 19.63 11.13 20.19 11.00 20.72 10.87 21.20 10.75 21.65 10.63 22.04 10.52 22.38 10.42 22.67 10.33 22.89 10.26 23.04 10.20 23.14 10.13 23.19 10.03 23.17 10.12 23.30 10.30 23.32 10.49 23.25 10.68 23.09 10.88 22.86 11.08 22.58 11.28 22.24 11.49 21.84 11.70 21.40 11.92 20.92 12.14 20.40ZM12.67 19.95 12.60 20.61 12.54 21.22 12.48 21.79 12.43 22.31 12.38 22.77 12.33 23.17 12.30 23.50 12.27 23.76 12.25 23.93 12.26 24.01 12.29 24.06 12.21 24.04 12.24 24.17 12.42 24.18 12.56 24.06 12.69 23.86 12.83 23.59 12.97 23.25 13.11 22.84 13.26 22.37 13.41 21.85 13.56 21.28 13.71 20.67ZM14.61 20.18 14.66 20.93 14.72 21.65 14.78 22.30 14.84 22.90 14.90 23.44 14.97 23.90 15.03 24.28 15.10 24.59 15.18 24.80 15.26 24.92 15.42 24.91 15.40 24.81 15.33 24.85 15.45 24.83 15.48 24.72 15.51 24.50 15.53 24.18 15.56 23.79 15.58 23.31 15.61 22.76 15.63 22.16 15.66 21.49 15.69 20.77ZM16.22 20.19 16.40 21.00 16.58 21.77 16.77 22.48 16.95 23.12 17.13 23.70 17.31 24.20 17.49 24.61 17.67 24.93 17.86 25.16 18.05 25.28 18.24 25.24 18.31 25.11 18.18 25.15 18.14 25.09 18.08 24.95 18.01 24.71 17.93 24.37 17.84 23.94 17.75 23.43 17.65 22.84 17.56 22.17 17.46 21.45 17.36 20.67ZM18.07 20.01 18.38 20.74 18.69 21.41 18.99 22.04 19.30 22.61 19.61 23.12 19.91 23.56 20.21 23.92 20.50 24.20 20.79 24.38 21.08 24.45 21.33 24.39 21.47 24.26 21.26 24.29 21.10 24.22 20.94 24.07 20.77 23.85 20.59 23.54 20.40 23.15 20.20 22.69 20.00 22.15 19.79 21.56 19.57 20.91 19.36 20.21ZM19.92 19.61 20.47 20.46 21.01 21.26 21.55 22.00 22.09 22.67 22.62 23.26 23.14 23.77 23.65 24.18 24.15 24.49 24.64 24.68 25.09 24.75 25.51 24.67 25.79 24.52 25.41 24.57 25.05 24.51 24.68 24.34 24.31 24.06 23.92 23.69 23.51 23.23 23.09 22.68 22.66 22.04 22.22 21.34 21.77 20.56 21.32 19.73ZM21.85 18.92 22.62 19.77 23.40 20.56 24.17 21.30 24.93 21.96 25.68 22.55 26.42 23.04 27.14 23.44 27.84 23.74 28.51 23.91 29.15 23.96 29.74 23.88 30.18 23.71 29.62 23.80 29.04 23.76 28.46 23.60 27.86 23.34 27.23 22.97 26.59 22.51 25.93 21.95 25.26 21.31 24.57 20.60 23.88 19.82 23.18 18.98ZM23.51 18.14 24.41 18.83 25.32 19.46 26.22 20.05 27.11 20.58 27.99 21.03 28.85 21.42 29.70 21.72 30.52 21.92 31.31 22.03 32.06 22.02 32.76 21.91 33.28 21.72 32.61 21.81 31.92 21.79 31.21 21.67 30.48 21.45 29.73 21.14 28.97 20.75 28.18 20.29 27.39 19.76 26.58 19.16 25.76 18.51 24.94 17.81ZM25.24 16.94 26.18 17.43 27.12 17.89 28.04 18.31 28.95 18.68 29.85 19.00 30.71 19.26 31.55 19.46 32.36 19.58 33.13 19.63 33.86 19.60 34.53 19.47 35.03 19.30 34.39 19.41 33.71 19.43 33.00 19.37 32.26 19.23 31.49 19.02 30.69 18.75 29.87 18.41 29.03 18.03 28.17 17.59 27.29 17.11 26.41 16.60ZM26.51 15.92 27.62 16.30 28.72 16.65 29.80 16.98 30.86 17.26 31.90 17.49 32.90 17.68 33.87 17.80 34.79 17.87 35.67 17.86 36.49 17.78 37.25 17.61 37.80 17.41 37.08 17.54 36.31 17.59 35.50 17.57 34.65 17.48 33.75 17.32 32.82 17.10 31.85 16.83 30.86 16.52 29.83 16.16 28.79 15.76 27.73 15.33ZM4.62 15.90 5.95 17.39 7.55 18.60 9.33 19.56 11.25 20.24 13.27 20.66 15.35 20.79 17.45 20.64 19.52 20.20 21.54 19.47 23.45 18.46 25.22 17.16 26.79 15.57 26.46 15.43 24.72 16.72 22.90 17.75 21.03 18.54 19.11 19.10 17.17 19.43 15.22 19.55 13.30 19.45 11.41 19.13 9.58 18.61 7.83 17.87 6.17 16.91Z"/></svg>`;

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
