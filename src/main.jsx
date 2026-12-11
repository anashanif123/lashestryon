import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import SetupPage from "./components/SetupPage.jsx";
import { SETUP, loadSalonFile } from "./config.js";
import "./styles.css";

// A salon file (?s=<id>) is read before the first render, so the salon's name and colour show at once.
loadSalonFile().finally(() => {
  createRoot(document.getElementById("root")).render(
    <React.StrictMode>{SETUP ? <SetupPage /> : <App />}</React.StrictMode>
  );
});
