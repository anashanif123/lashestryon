import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import SetupPage from "./components/SetupPage.jsx";
import { EMBED, SETUP, loadSalonFile } from "./config.js";
import { initAnalytics } from "./lib/analytics.js";
import "./styles.css";

// The embed and the salon setup page are tools, not pages to show in search results.
if (EMBED || SETUP) {
  const robots = document.querySelector('meta[name="robots"]');
  if (robots) robots.setAttribute("content", "noindex, follow");
}

initAnalytics();

// A salon file (?s=<id>) is read before the first render, so the salon's name and colour show at once.
loadSalonFile().finally(() => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>{SETUP ? <SetupPage /> : <App />}</React.StrictMode>
  );
});
