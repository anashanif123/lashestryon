// Copies the MediaPipe WASM files and downloads the face model into public/mediapipe,
// for `npm run build:selfhost` (the build Vercel runs, see vercel.json).
// If the model download fails, the build still goes on: the app then loads the model
// from Google's server instead (see MODEL_URLS in src/config.js).
import { cpSync, mkdirSync, existsSync, writeFileSync, statSync } from "node:fs";

const MODEL =
  "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task";
const OUT = "public/mediapipe/face_landmarker.task";

mkdirSync("public/mediapipe", { recursive: true });
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe/wasm", { recursive: true });

if (!existsSync(OUT) || statSync(OUT).size < 500000) {
  try {
    const res = await fetch(MODEL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length < 500000) throw new Error(`only ${bytes.length} bytes`);
    writeFileSync(OUT, bytes);
  } catch (err) {
    console.warn(`Warning: face model download failed (${err.message}). The app will load it from Google instead.`);
  }
}
console.log("MediaPipe files ready in public/mediapipe");
