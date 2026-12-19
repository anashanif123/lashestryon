// Copies the MediaPipe WASM files and downloads the face and hand models into public/mediapipe,
// for `npm run build:selfhost` (the build Vercel runs, see vercel.json).
// If the model download fails, the build still goes on: the app then loads the model
// from Google's server instead (see MODEL_URLS in src/config.js).
import { cpSync, mkdirSync, existsSync, writeFileSync, statSync } from "node:fs";

// [url, file, smallest real size]. The hand model is for the nail try-on (/nails/).
const MODELS = [
  [
    "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
    "public/mediapipe/face_landmarker.task",
    500000,
  ],
  [
    "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
    "public/mediapipe/hand_landmarker.task",
    1000000,
  ],
];

mkdirSync("public/mediapipe", { recursive: true });
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe/wasm", { recursive: true });
// ONNX Runtime's WebAssembly files, the fallback for the nail model (src/lib/nailSegmenter.js).
mkdirSync("public/ort", { recursive: true });
for (const f of ["ort-wasm-simd-threaded.wasm", "ort-wasm-simd-threaded.mjs"]) {
  cpSync(`node_modules/onnxruntime-web/dist/${f}`, `public/ort/${f}`);
}

for (const [MODEL, OUT, MIN] of MODELS) {
  if (existsSync(OUT) && statSync(OUT).size >= MIN) continue;
  try {
    const res = await fetch(MODEL);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length < MIN) throw new Error(`only ${bytes.length} bytes`);
    writeFileSync(OUT, bytes);
  } catch (err) {
    console.warn(`Warning: ${OUT} download failed (${err.message}). The app will load it from Google instead.`);
  }
}
console.log("MediaPipe files ready in public/mediapipe");
