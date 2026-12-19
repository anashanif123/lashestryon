// Finds the real outline of each nail with a small segmentation model we trained
// (MobileNetV2 + U-Net, ~0.56M parameters, public/models/nail-seg.onnx), run in the browser
// with ONNX Runtime Web. It looks at one fingertip at a time: a 128x128 crop around the place
// where the hand points say the nail should be. From the nail it finds, the try-on takes the
// nail's centre line, cuticle, tip and width, so the polish follows the real nail.
//
// Everything stays on the device. If the model can't load, the try-on keeps the estimate
// from the hand points.

const SIZE = 128;
const MODEL_URL = "/models/nail-seg.onnx";

let loading = null;

async function createSession() {
  const buf = await (await fetch(new URL(MODEL_URL, window.location.origin))).arrayBuffer();
  // WebGL first (small download); the WebAssembly build is the fallback.
  try {
    const ort = await import("onnxruntime-web/webgl");
    const session = await ort.InferenceSession.create(buf, { executionProviders: ["webgl"] });
    return { ort, session, backend: "webgl" };
  } catch (err) {
    console.warn("Nail model: WebGL failed, trying WebAssembly", err);
    const ort = await import("onnxruntime-web/wasm");
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = new URL("/ort/", window.location.origin).href;
    const session = await ort.InferenceSession.create(buf, { executionProviders: ["wasm"] });
    return { ort, session, backend: "wasm" };
  }
}

export function loadNailModel() {
  if (!loading) {
    loading = createSession().catch((err) => {
      loading = null;
      throw err;
    });
  }
  return loading;
}

// Crop around a nail, turned so the finger points up. Returns the crop and the mapping back.
function cropFor(source, nail) {
  const angle = Math.atan2(nail.dir.y, nail.dir.x) + Math.PI / 2; // finger direction -> up
  const cx = nail.base.x + nail.dir.x * nail.length * 0.5;
  const cy = nail.base.y + nail.dir.y * nail.length * 0.5;
  const side = Math.max(16, nail.length * 2.6);
  const scale = SIZE / side;
  const c = document.createElement("canvas");
  c.width = SIZE;
  c.height = SIZE;
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.translate(SIZE / 2, SIZE / 2);
  ctx.scale(scale, scale);
  ctx.rotate(-angle);
  ctx.translate(-cx, -cy);
  ctx.drawImage(source, 0, 0);
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // crop pixel (u, v) -> image point
  const toImage = (u, v) => {
    const x = (u - SIZE / 2) / scale;
    const y = (v - SIZE / 2) / scale;
    return { x: cx + x * cos - y * sin, y: cy + x * sin + y * cos };
  };
  return { canvas: c, ctx, toImage, scale };
}

// The connected blob of nail pixels closest to the crop centre.
function centreBlob(mask) {
  const seen = new Uint8Array(mask.length);
  let best = null;
  let bestD = Infinity;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i] || seen[i]) continue;
    const blob = [];
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const j = stack.pop();
      blob.push(j);
      const x = j % SIZE;
      const y = (j / SIZE) | 0;
      const near = [x > 0 ? j - 1 : -1, x < SIZE - 1 ? j + 1 : -1, y > 0 ? j - SIZE : -1, y < SIZE - 1 ? j + SIZE : -1];
      for (const k of near) {
        if (k >= 0 && mask[k] && !seen[k]) {
          seen[k] = 1;
          stack.push(k);
        }
      }
    }
    let sx = 0;
    let sy = 0;
    for (const j of blob) {
      sx += j % SIZE;
      sy += (j / SIZE) | 0;
    }
    const d = Math.hypot(sx / blob.length - SIZE / 2, sy / blob.length - SIZE / 2);
    if (d < bestD) {
      bestD = d;
      best = blob;
    }
  }
  return best ? { blob: best, dist: bestD } : null;
}

/**
 * Fits each nail to its real outline. nails: from getNails(). Returns new nail objects
 * (same keys) with { fitted: true } where the model found a clear nail; others unchanged.
 */
export async function fitNails(source, nails) {
  const { ort, session } = await loadNailModel();
  const todo = nails.filter((n) => n.facingNormal > 0.02 && n.length > 3);
  if (!todo.length) return nails;
  const crops = todo.map((n) => cropFor(source, n));
  // One fingertip at a time (the model takes a single 128x128 crop).
  const results = [];
  for (const cr of crops) {
    const px = cr.ctx.getImageData(0, 0, SIZE, SIZE).data;
    const data = new Float32Array(3 * SIZE * SIZE);
    for (let p = 0; p < SIZE * SIZE; p++) {
      data[p] = px[p * 4] / 127.5 - 1;
      data[SIZE * SIZE + p] = px[p * 4 + 1] / 127.5 - 1;
      data[2 * SIZE * SIZE + p] = px[p * 4 + 2] / 127.5 - 1;
    }
    const input = new ort.Tensor("float32", data, [1, 3, SIZE, SIZE]);
    const out = await session.run({ [session.inputNames[0]]: input });
    results.push(out[session.outputNames[0]].data);
  }

  const fitted = new Map();
  todo.forEach((n, i) => {
    const logits = results[i];
    const mask = new Uint8Array(SIZE * SIZE);
    for (let p = 0; p < SIZE * SIZE; p++) mask[p] = logits[p] > 0 ? 1 : 0;
    const found = centreBlob(mask);
    if (!found) return;
    const { blob, dist } = found;
    const area = blob.length / (SIZE * SIZE);
    // A nail fills roughly 4-30% of the crop and sits near its middle.
    if (area < 0.03 || area > 0.4 || dist > SIZE * 0.3) return;
    // Principal axis of the blob, in crop pixels.
    let mx = 0;
    let my = 0;
    for (const j of blob) {
      mx += j % SIZE;
      my += (j / SIZE) | 0;
    }
    mx /= blob.length;
    my /= blob.length;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (const j of blob) {
      const dx = (j % SIZE) - mx;
      const dy = ((j / SIZE) | 0) - my;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    const theta = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    let ax = Math.cos(theta);
    let ay = Math.sin(theta);
    const elong = Math.sqrt((sxx + syy + Math.hypot(sxx - syy, 2 * sxy)) / Math.max(1e-6, sxx + syy - Math.hypot(sxx - syy, 2 * sxy)));
    // The finger points up in the crop; keep the axis pointing that way, and trust it only on a long nail.
    if (ay > 0) {
      ax = -ax;
      ay = -ay;
    }
    if (elong < 1.15 || Math.abs(ay) < 0.6) {
      ax = 0;
      ay = -1;
    }
    const along = [];
    const across = [];
    for (const j of blob) {
      const dx = (j % SIZE) - mx;
      const dy = ((j / SIZE) | 0) - my;
      along.push(dx * ax + dy * ay);
      across.push(Math.abs(-dx * ay + dy * ax));
    }
    along.sort((a, b) => a - b);
    across.sort((a, b) => a - b);
    const q = (arr, t) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(t * (arr.length - 1))))];
    const back = q(along, 0.02); // cuticle side
    const front = q(along, 0.99); // free edge
    const half = q(across, 0.96);
    const base = cropToImage(crops[i], mx + ax * back, my + ay * back);
    const tip = cropToImage(crops[i], mx + ax * front, my + ay * front);
    const len = Math.hypot(tip.x - base.x, tip.y - base.y);
    if (len < 2) return;
    const scale = crops[i].scale;
    fitted.set(n.key, {
      ...n,
      base,
      dir: { x: (tip.x - base.x) / len, y: (tip.y - base.y) / len },
      length: len,
      width: (half * 2.05) / scale,
      // The model sees the nail, so a curled finger that shows its nail is painted too.
      facing: Math.max(n.facing, Math.min(1, n.facingNormal * 1.5)),
      fitted: true,
    });
  });
  // A nail far smaller than the other nails on the same hand is a fingertip tucked into the palm.
  const out = nails.map((n) => fitted.get(n.key) || n);
  for (const n of out) {
    const same = out.filter((m) => m.hand === n.hand && m.fitted && m.facing > 0.02).map((m) => m.width).sort((a, b) => a - b);
    const typical = same.length ? same[Math.floor(same.length / 2)] : 0;
    if (n.fitted && (n.width < 5 || (typical && n.id !== "thumb" && n.width < typical * 0.45))) n.facing = 0;
  }
  return out;
}

function cropToImage(cr, u, v) {
  return cr.toImage(u + 0.5, v + 0.5);
}

// ---------- live camera ----------
// The model is too slow to run on every video frame, so in the live camera it runs in the
// background on the latest frame and we keep, for each nail, how the real nail differs from
// the hand-point estimate (shift, turn, length and width, measured along the finger). Every
// frame applies that difference to the fresh estimate, so the polish stays on the real nail
// as the hand moves, and the next model result refreshes it.

/** How the fitted nail differs from the estimate, measured in the estimate's own frame. */
export function nailCorrection(est, fit) {
  const d = est.dir;
  const p = { x: -d.y, y: d.x };
  const dx = fit.base.x - est.base.x;
  const dy = fit.base.y - est.base.y;
  return {
    u: (dx * d.x + dy * d.y) / est.length,
    v: (dx * p.x + dy * p.y) / est.length,
    ang: Math.atan2(d.x * fit.dir.y - d.y * fit.dir.x, d.x * fit.dir.x + d.y * fit.dir.y),
    kl: fit.length / est.length,
    kw: fit.width / est.width,
    hidden: !(fit.facing > 0.02),
  };
}

/** Blends a new correction into the old one, so a fresh model result doesn't make the nail jump. */
export function blendCorrection(prev, next, t = 0.6) {
  if (!prev) return next;
  const l = (a, b) => a + (b - a) * t;
  let da = next.ang - prev.ang;
  while (da > Math.PI) da -= 2 * Math.PI;
  while (da < -Math.PI) da += 2 * Math.PI;
  return { u: l(prev.u, next.u), v: l(prev.v, next.v), ang: prev.ang + da * t, kl: l(prev.kl, next.kl), kw: l(prev.kw, next.kw), hidden: next.hidden };
}

/** Applies a correction to this frame's estimate of the same nail. */
export function applyCorrection(est, c) {
  const d = est.dir;
  const p = { x: -d.y, y: d.x };
  const cos = Math.cos(c.ang);
  const sin = Math.sin(c.ang);
  return {
    ...est,
    base: { x: est.base.x + (c.u * d.x + c.v * p.x) * est.length, y: est.base.y + (c.u * d.y + c.v * p.y) * est.length },
    dir: { x: d.x * cos - d.y * sin, y: d.x * sin + d.y * cos },
    length: est.length * c.kl,
    width: est.width * c.kw,
    facing: c.hidden ? 0 : Math.max(est.facing, Math.min(1, est.facingNormal * 1.5)),
    fitted: true,
  };
}
