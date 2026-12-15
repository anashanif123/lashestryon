import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import SetupPage from "./components/SetupPage.jsx";
import { EMBED, SETUP, loadSalonFile } from "./config.js";
import { initAnalytics } from "./lib/analytics.js";
import "lenis/dist/lenis.css";
import "./styles.css";
import { startSmoothScroll } from "./lib/smoothScroll.js";

// The embed and the salon setup page are tools, not pages to show in search results.
if (EMBED || SETUP) {
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.setAttribute("content", "noindex, follow");
}

initAnalytics();

// Smooth scrolling on the site itself; the embed and the setup page are tools and keep native scrolling.
if (!EMBED && !SETUP) startSmoothScroll();

// A salon file (?s=<id>) is read before the first render, so the salon's name and colour show at once.
loadSalonFile().finally(() => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>
      <ErrorBoundary>{SETUP ? <SetupPage /> : <App />}</ErrorBoundary>
    </React.StrictMode>
  );
});
