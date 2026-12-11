// Loads Google MediaPipe Face Landmarker once and finds 478 face points.
// Everything runs in the browser: no API key, no server, the photo never leaves the device.
//
// Loading is built to be hard to break:
// - the WASM files and the model are tried from this site first, then from public CDNs;
// - each download has a time limit, so a stuck network shows an error instead of spinning forever;
// - the model download reports progress for slow phone connections;
// - browsers without WebGL2 (MediaPipe needs it, even on the CPU) get their own clear message.

import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { WASM_URLS, MODEL_URLS } from "../config.js";

const FETCH_TIMEOUT_MS = 20000; // per try, until the first bytes arrive
const MODEL_TIMEOUT_MS = 90000; // whole model download (~3.7 MB) on a slow connection

/** Error with a `code`: "no-webgl" | "network" | "failed". */
export class LoadError extends Error {
  constructor(code, message, cause) {
    super(message);
    this.code = code;
    this.cause = cause;
  }
}

/** True when this browser can give MediaPipe a WebGL2 context. */
export function hasWebGL2() {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2");
    if (!gl) return false;
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

async function fetchWithTimeout(url, ms, init = {}) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: ctrl.signal });
  } finally {
    clearTimeout(timer);
  }
}

// First WASM folder whose loader script answers. The browser keeps the file in its cache,
// so MediaPipe's own load right after does not download it twice.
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
  throw new LoadError("network", "Couldn't download the face model files.", lastErr);
}

async function readWithProgress(res, onProgress) {
  const total = Number(res.headers.get("content-length")) || 0;
  if (!res.body || !total) return new Uint8Array(await res.arrayBuffer());
  const reader = res.body.getReader();
  const out = new Uint8Array(total);
  let got = 0;
  let chunks = null; // used only if the server sent more than it announced
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!chunks && got + value.length <= total) out.set(value, got);
    else (chunks ||= [out.subarray(0, got)]).push(value);
    got += value.length;
    onProgress?.(Math.min(1, got / total));
  }
  if (!chunks) return got === total ? out : out.subarray(0, got);
  const merged = new Uint8Array(got);
  let at = 0;
  for (const c of chunks) {
    merged.set(c, at);
    at += c.length;
  }
  return merged;
}

function fromBase64(textValue) {
  const bin = atob(textValue.trim());
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

async function downloadModel(onProgress) {
  let lastErr;
  for (const url of MODEL_URLS) {
    try {
      const res = await fetchWithTimeout(url, MODEL_TIMEOUT_MS);
      if (!res.ok) throw new Error(`${res.status} for ${url}`);
      // A ".b64.txt" model is a base64 text copy (for hosts that only serve common file types).
      if (url.endsWith(".b64.txt")) return fromBase64(await res.text());
      const bytes = await readWithProgress(res, onProgress);
      // An HTML error page served with status 200 is far smaller than the real model.
      if (bytes.length < 500000) throw new Error(`Model from ${url} is too small (${bytes.length} bytes)`);
      return bytes;
    } catch (err) {
      lastErr = err;
    }
  }
  throw new LoadError("network", "Couldn't download the face model.", lastErr);
}

let landmarker = null;
let loading = null;
let currentMode = "IMAGE";
const listeners = new Set();

/**
 * Loads the model once. Safe to call many times; later calls share the first load.
 * onProgress(0..1) is called while the model downloads.
 */
export async function getLandmarker(onProgress) {
  if (landmarker) return landmarker;
  if (onProgress) listeners.add(onProgress);
  if (!loading) {
    loading = (async () => {
      if (!hasWebGL2()) {
        throw new LoadError(
          "no-webgl",
          "This browser has graphics (WebGL) turned off, and the try-on needs it."
        );
      }
      const [vision, modelBytes] = await Promise.all([
        pickWasm(),
        downloadModel((p) => listeners.forEach((fn) => fn(p))),
      ]);
      const options = (delegate) => ({
        baseOptions: { modelAssetBuffer: modelBytes, delegate },
        runningMode: "IMAGE",
        numFaces: 1,
      });
      try {
        // GPU is faster; some phones and old laptops do not support it.
        landmarker = await FaceLandmarker.createFromOptions(vision, options("GPU"));
      } catch (gpuErr) {
        try {
          landmarker = await FaceLandmarker.createFromOptions(vision, options("CPU"));
        } catch (cpuErr) {
          console.error("Face model failed on GPU and CPU", gpuErr, cpuErr);
          throw new LoadError("failed", "The face model couldn't start in this browser.", cpuErr);
        }
      }
      currentMode = "IMAGE";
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

/** Starts the download in the background (e.g. when the client taps Upload), ignoring errors. */
export function preloadLandmarker() {
  if (landmarker || loading) return;
  getLandmarker().catch(() => {});
}

async function setMode(mode) {
  const lm = await getLandmarker();
  if (currentMode !== mode) {
    await lm.setOptions({ runningMode: mode });
    currentMode = mode;
  }
  return lm;
}

/** Points for a still photo (img or canvas). Returns null when no face is found. */
export async function detectImage(source) {
  const lm = await setMode("IMAGE");
  const result = lm.detect(source);
  return result.faceLandmarks?.[0] ?? null;
}

/** Points for one camera frame. Call setVideoMode() once before the loop. */
export function detectVideoFrame(video, timestampMs) {
  if (!landmarker || currentMode !== "VIDEO") return null;
  const result = landmarker.detectForVideo(video, timestampMs);
  return result.faceLandmarks?.[0] ?? null;
}

export async function setVideoMode() {
  await setMode("VIDEO");
}
