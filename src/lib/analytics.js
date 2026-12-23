// Google Analytics 4 and the Rampify tracker for lashtryon.com (VITE_GA_ID can override the GA ID). Neither loads inside the salon embed or the setup page, so salons' own sites are not tracked.
import { EMBED, SETUP } from "../config.js";

const GA_ID = import.meta.env.VITE_GA_ID || "G-R2H11EXNB8"; // lashtryon.com web stream
// Rampify: cookie-free visit and conversion tracking (no consent banner needed). Same tag as scripts/site-chrome.mjs RAMPIFY_TAG.
const RAMPIFY_SRC = "https://www.rampify.dev/tracker.js";
const RAMPIFY_SITE_ID = "4f1ebc2e-4013-4545-8ea4-70c8c2fe4791";

let ready = false;

export function initAnalytics() {
  if (ready || !/^G-[A-Z0-9]+$/.test(GA_ID) || EMBED || SETUP) return;
  ready = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments);
  };
  window.gtag("js", new Date());
  window.gtag("config", GA_ID, { anonymize_ip: true });
  const s = document.createElement("script");
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(s);
  const r = document.createElement("script");
  r.defer = true;
  r.src = RAMPIFY_SRC;
  r.dataset.siteId = RAMPIFY_SITE_ID;
  document.head.appendChild(r);
}

/** Record a Rampify conversion by label (only the label is sent). Does nothing when tracking is off. */
export function trackConversion(label) {
  if (ready) window.rampify?.trackConversion?.({ label });
}

/** Send one event, such as "photo_added" or "generate_lead". Does nothing when analytics is off. */
export function track(name, params = {}) {
  if (ready && typeof window.gtag === "function") window.gtag("event", name, params);
}
