// Loads Google MediaPipe Hand Landmarker once and finds 21 points on each hand (up to 2 hands).
// Same approach as faceLandmarker.js: runs in the browser, the photo never leaves the device,
// files come from this site first and public CDNs after, each download has a time limit.

import { HandLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { LoadError, hasWebGL2 } from "./faceLandmarker.js";
import { MEDIAPIPE_VERSION } from "../config.js";

const SELF_HOST = import.meta.env.VITE_SELF_HOST_MEDIAPIPE === "1";
// The nail page lives in /nails/, so self-hosted files are read from the site root.
const root = (path) => new URL(path, window.location.origin).href;

const WASM_URLS = [
  ...(SELF_HOST ? [root("/mediapipe/wasm")] : []),
  `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
  `https://unpkg.com/@mediapipe/tasks-vision@${MEDIAPIPE_VERSION}/wasm`,
];
const MODEL_URLS = [
  ...(SELF_HOST ? [root("/mediapipe/hand_landmarker.task")] : []),
  "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
];

const FETCH_TIMEOUT_MS = 20000;
const MODEL_TIMEOUT_MS = 90000; // ~7.8 MB on a slow phone connection

async function fetchWithTimeout(url, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function pickWasm() {
  let lastErr;
  for (const base of WASM_URLS) {
    try {
      const fileset = await FilesetResolver.forVisionTasks(base);
      const res = await fetchWithTimeout(fileset.wasmLoaderPath, FETCH_TIMEOUT_MS);
      if (res.ok) return fileset;
      lastErr = new Error(`${res.status} for ${fileset.wasmLoaderPath}`);
    } catch (err) {
      lastErr = err;
    }
  }
  throw new LoadError("network", "Couldn't download the hand model files.", lastErr);
}

async function readWithProgress(res, onProgress) {
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const parts = [];
  let got = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    parts.push(value);
    got += value.length;
    onProgress?.(Math.min(1, got / total));
  }
  const out = new Uint8Array(got);
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

async function downloadModel(onProgress) {
  let lastErr;
  for (const url of MODEL_URLS) {
    try {
      const res = await fetchWithTimeout(url, MODEL_TIMEOUT_MS);
      if (!res.ok) throw new Error(`${res.status} for ${url}`);
      const bytes = await readWithProgress(res, onProgress);
      // An HTML error page served with status 200 is far smaller than the real model.
      if (bytes.length < 1000000) throw new Error(`Model from ${url} is too small (${bytes.length} bytes)`);
      return bytes;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new LoadError("network", "Couldn't download the hand model.", lastErr);
}

let landmarker = null;
let loading = null;
let currentMode = "IMAGE";
const listeners = new Set();

/** Loads the model once; later calls share the first load. onProgress(0..1) while downloading. */
export async function getHandLandmarker(onProgress) {
  if (landmarker) return landmarker;
  if (onProgress) listeners.add(onProgress);
  if (!loading) {
    loading = (async () => {
      if (!hasWebGL2()) {
        throw new LoadError("no-webgl", "This browser has graphics (WebGL) turned off, and the try-on needs it.");
      }
      const [vision, modelBytes] = await Promise.all([
        pickWasm(),
        downloadModel((p) => listeners.forEach((fn) => fn(p))),
      ]);
      const options = (delegate) => ({
        baseOptions: { modelAssetBuffer: modelBytes, delegate },
        runningMode: "IMAGE",
        numHands: 2,
        minHandDetectionConfidence: 0.4,
        minHandPresenceConfidence: 0.4,
      });
      try {
        landmarker = await HandLandmarker.createFromOptions(vision, options("GPU"));
      } catch (gpuErr) {
        try {
          landmarker = await HandLandmarker.createFromOptions(vision, options("CPU"));
        } catch (cpuErr) {
          console.error("Hand model failed on GPU and CPU", gpuErr, cpuErr);
          throw new LoadError("failed", "The hand model couldn't start in this browser.", cpuErr);
        }
      }
      return landmarker;
    })();
  }
  try {
    return await loading;
  } catch (err) {
    loading = null; // allow a retry after a network error
    throw err instanceof LoadError ? err : new LoadError("failed", String(err?.message || err), err);
  } finally {
    if (onProgress) listeners.delete(onProgress);
  }
}

async function setMode(mode) {
  const lm = await getHandLandmarker();
  if (currentMode !== mode) {
    await lm.setOptions({ runningMode: mode });
    currentMode = mode;
  }
  return lm;
}

/** Switch to live camera mode once, before calling detectVideoFrame in a loop. */
export async function setHandVideoMode() {
  await setMode("VIDEO");
}

/** Hands in one camera frame (same shape as detectHands). Empty until setHandVideoMode() is done. */
export function detectVideoFrame(video, timestampMs) {
  if (!landmarker || currentMode !== "VIDEO") return [];
  const r = landmarker.detectForVideo(video, timestampMs);
  return (r.landmarks || []).map((landmarks, i) => ({
    landmarks,
    handedness: r.handedness?.[i]?.[0]?.categoryName || "Right",
  }));
}

export function preloadHandLandmarker() {
  if (landmarker || loading) return;
  getHandLandmarker().catch(() => {});
}

/**
 * Hands in a still photo: [{ landmarks, handedness }]. Empty when no hand is found.
 * If nothing is found, it tries once more on a smaller copy (helps with very close-up photos).
 */
export async function detectHands(source) {
  const lm = await setMode("IMAGE");
  const read = (img) => {
    const r = lm.detect(img);
    return (r.landmarks || []).map((landmarks, i) => ({
      landmarks,
      handedness: r.handedness?.[i]?.[0]?.categoryName || "Right",
      score: r.handedness?.[i]?.[0]?.score ?? 0,
    }));
  };
  let hands = read(source);
  if (hands.length) return hands;
  // Second try: the photo in the middle of a bigger, padded canvas.
  const pad = document.createElement("canvas");
  const side = Math.max(source.width, source.height) * 1.6;
  pad.width = Math.round(side);
  pad.height = Math.round(side);
  const ctx = pad.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, pad.width, pad.height);
  const ox = (pad.width - source.width) / 2;
  const oy = (pad.height - source.height) / 2;
  ctx.drawImage(source, ox, oy);
  hands = read(pad).map((h) => ({
    ...h,
    landmarks: h.landmarks.map((p) => ({
      x: (p.x * pad.width - ox) / source.width,
      y: (p.y * pad.height - oy) / source.height,
      z: (p.z * pad.width) / source.width,
    })),
  }));
  return hands;
}
