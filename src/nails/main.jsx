import React from "react";
import { createRoot } from "react-dom/client";
import NailApp from "./NailApp.jsx";
import ErrorBoundary from "../components/ErrorBoundary.jsx";
import { initAnalytics } from "../lib/analytics.js";
// nails.css pulls in the site styles itself, so the lash page's CSS bundle stays exactly as it was.
import "./nails.css";

initAnalytics();

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ErrorBoundary>
      <NailApp />
    </ErrorBoundary>
  </React.StrictMode>
);
