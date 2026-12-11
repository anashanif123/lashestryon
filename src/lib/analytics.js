// Google Analytics 4 for lashtryon.com (VITE_GA_ID can override the ID). It never loads inside the salon embed or the setup page, so salons' own sites are not tracked.
import { EMBED, SETUP } from "../config.js";

const GA_ID = import.meta.env.VITE_GA_ID || "G-R2H11EXNB8"; // lashtryon.com web stream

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
}

/** Send one event, such as "photo_added" or "generate_lead". Does nothing when analytics is off. */
export function track(name, params = {}) {
  if (ready && typeof window.gtag === "function") window.gtag("event", name, params);
}
