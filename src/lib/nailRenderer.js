// Paints nail polish on a canvas: shape, colour, design, finish, shading and gloss.
// Drawing is in image pixels; the caller sets any view transform first.
// Every nail can have its own look (accent nails); see drawNails().

export const NAIL_SHAPES = [
  { id: "round", name: "Round" },
  { id: "oval", name: "Oval" },
  { id: "squoval", name: "Squoval" },
  { id: "square", name: "Square" },
  { id: "almond", name: "Almond" },
  { id: "coffin", name: "Coffin" },
  { id: "stiletto", name: "Stiletto" },
];

export const NAIL_LENGTHS = [
  { id: "short", name: "Short", extra: 0 },
  { id: "medium", name: "Medium", extra: 0.28 },
  { id: "long", name: "Long", extra: 0.6 },
  { id: "xl", name: "Extra long", extra: 0.95 },
];

// accent: true when the design uses the second colour.
export const NAIL_DESIGNS = [
  { id: "solid", name: "Solid" },
  { id: "french", name: "French tip" },
  { id: "ombre", name: "Ombré", accent: true },
  { id: "glitter", name: "Glitter" },
  { id: "chrome", name: "Chrome" },
  { id: "cat-eye", name: "Cat eye", accent: true },
  { id: "aura", name: "Aura", accent: true },
  { id: "marble", name: "Marble", accent: true },
  { id: "half-moon", name: "Half moon", accent: true },
  { id: "dots", name: "Polka dots", accent: true },
  { id: "hearts", name: "Hearts", accent: true },
  { id: "stars", name: "Stars", accent: true },
  { id: "leopard", name: "Leopard", accent: true },
  { id: "swirl", name: "Swirl", accent: true },
  { id: "gem", name: "Gem", accent: true },
];

export const NAIL_FINISHES = [
  { id: "gloss", name: "Gloss" },
  { id: "matte", name: "Matte" },
  { id: "jelly", name: "Jelly" },
  { id: "pearl", name: "Pearl" },
  { id: "shimmer", name: "Shimmer" },
  { id: "metallic", name: "Metallic" },
];

export const DEFAULT_LOOK = {
  color: "#b3121f",
  color2: "#f3efe9", // accent colour for designs that use two
  design: "solid",
  finish: "gloss",
  shape: "round",
  length: "short",
  size: 1, // width scale for all nails
  reach: 0, // moves all nails toward the tip (+) or the knuckle (-), share of the nail length
};

// ---------- colour helpers ----------
export function hexToRgb(hex) {
  const v = parseInt(String(hex).replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
export const luma = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;
const WHITE = [255, 255, 255];
const BLACK = [0, 0, 0];
const NUDE = [242, 214, 205];

// Small seeded random numbers, so patterns do not jump on every redraw.
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 100000) / 100000;
  };
}

// ---------- nail outline in local space ----------
// x across the nail (-w/2..w/2), y from the cuticle (0) to the free edge (len).
export function nailPath(ctx, w, len, shape) {
  const hw = w / 2;
  const c = w * 0.2; // cuticle curve: corners sit this far past the middle of the cuticle
  const k = 0.5523;
  ctx.beginPath();
  ctx.moveTo(-hw, c);
  ctx.bezierCurveTo(-hw, -c / 3, hw, -c / 3, hw, c);
  if (shape === "square" || shape === "squoval") {
    const r = Math.min(w * (shape === "squoval" ? 0.3 : 0.12), len * 0.35);
    ctx.lineTo(hw, len - r);
    ctx.quadraticCurveTo(hw, len, hw - r, len);
    ctx.lineTo(-hw + r, len);
    ctx.quadraticCurveTo(-hw, len, -hw, len - r);
  } else if (shape === "almond" || shape === "stiletto") {
    const sy = Math.max(c, len * (shape === "stiletto" ? 0.3 : 0.42));
    const tip = shape === "stiletto" ? 0.03 : 0.14;
    const bow = shape === "stiletto" ? 0.35 : 0.55;
    ctx.lineTo(hw, sy);
    ctx.bezierCurveTo(hw, sy + (len - sy) * bow, w * tip, len * 0.97, 0, len);
    ctx.bezierCurveTo(-w * tip, len * 0.97, -hw, sy + (len - sy) * bow, -hw, sy);
  } else if (shape === "coffin") {
    const sy = Math.max(c, len * 0.42);
    const tw = w * 0.27;
    const r = w * 0.05;
    ctx.lineTo(hw, sy);
    ctx.lineTo(tw, len - r);
    ctx.quadraticCurveTo(tw * 0.95, len, tw - r, len);
    ctx.lineTo(-tw + r, len);
    ctx.quadraticCurveTo(-tw * 0.95, len, -tw, len - r);
    ctx.lineTo(-hw, sy);
  } else {
    // round (a half circle) and oval (a longer, softer curve)
    const r =
      shape === "oval"
        ? Math.min(len * 0.55, Math.max(len - c, w * 0.2))
        : Math.min(w * 0.46, Math.max(len - c, w * 0.2));
    ctx.lineTo(hw, len - r);
    ctx.bezierCurveTo(hw, len - r + r * k, hw * k, len, 0, len);
    ctx.bezierCurveTo(-hw * k, len, -hw, len - r + r * k, -hw, len - r);
  }
  ctx.closePath();
}

// ---------- small shapes for nail art ----------
function heart(ctx, x, y, s) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.35);
  ctx.bezierCurveTo(x - s * 0.9, y - s * 0.2, x - s * 0.45, y - s * 0.85, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.2, x, y + s * 0.35);
  ctx.fill();
}
function star(ctx, x, y, r, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = rot + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.sin(a) * rr, y + Math.cos(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
}

function fill(ctx, w, len, style) {
  ctx.fillStyle = style;
  ctx.fillRect(-w, -w, w * 2, len + w * 2);
}

function fillDesign(ctx, w, len, look, seed, alpha) {
  const base = hexToRgb(look.color);
  const acc = hexToRgb(look.color2 || "#f3efe9");
  const rand = rng(seed);
  const d = look.design;

  if (d === "french") {
    fill(ctx, w, len, rgba(NUDE, 0.9 * alpha));
    const tipStart = len - Math.max(len * 0.3, w * 0.32);
    ctx.fillStyle = rgba(base, alpha);
    ctx.beginPath();
    ctx.moveTo(-w, tipStart - w * 0.18);
    ctx.quadraticCurveTo(0, tipStart + w * 0.22, w, tipStart - w * 0.18);
    ctx.lineTo(w, len + w);
    ctx.lineTo(-w, len + w);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (d === "ombre") {
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, rgba(acc, alpha));
    g.addColorStop(0.25, rgba(mix(acc, base, 0.2), alpha));
    g.addColorStop(1, rgba(base, alpha));
    fill(ctx, w, len, g);
    return;
  }
  if (d === "chrome") {
    const light = mix(base, WHITE, 0.78);
    const dark = mix(base, BLACK, 0.45);
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, len * 0.35);
    g.addColorStop(0, rgba(dark, alpha));
    g.addColorStop(0.28, rgba(base, alpha));
    g.addColorStop(0.45, rgba(light, alpha));
    g.addColorStop(0.55, rgba(mix(light, base, 0.3), alpha));
    g.addColorStop(0.75, rgba(base, alpha));
    g.addColorStop(1, rgba(dark, alpha));
    fill(ctx, w, len, g);
    return;
  }
  if (d === "cat-eye") {
    // Dark base with a soft diagonal band of light, like magnetic polish.
    fill(ctx, w, len, rgba(mix(base, BLACK, 0.45), alpha));
    ctx.save();
    ctx.rotate(-0.35);
    const g = ctx.createLinearGradient(-w * 0.45, 0, w * 0.45, 0);
    g.addColorStop(0, rgba(acc, 0));
    g.addColorStop(0.42, rgba(mix(acc, WHITE, 0.2), 0.75 * alpha));
    g.addColorStop(0.5, rgba(mix(acc, WHITE, 0.55), 0.95 * alpha));
    g.addColorStop(0.58, rgba(mix(acc, WHITE, 0.2), 0.75 * alpha));
    g.addColorStop(1, rgba(acc, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-w, -len, w * 2, len * 3);
    ctx.restore();
    return;
  }
  if (d === "aura") {
    fill(ctx, w, len, rgba(base, alpha));
    const g = ctx.createRadialGradient(0, len * 0.5, 0, 0, len * 0.5, Math.max(w, len) * 0.55);
    g.addColorStop(0, rgba(acc, alpha));
    g.addColorStop(0.35, rgba(acc, 0.75 * alpha));
    g.addColorStop(1, rgba(acc, 0));
    fill(ctx, w, len, g);
    return;
  }

  // The rest start from a solid base.
  fill(ctx, w, len, rgba(base, alpha));

  if (d === "glitter") {
    const count = Math.round(Math.max(40, (w * len) / 5));
    const light = mix(base, WHITE, 0.8);
    const deep = mix(base, BLACK, 0.55);
    for (let i = 0; i < count; i++) {
      const t = rand();
      ctx.fillStyle =
        t > 0.92 ? `rgba(255,255,255,${0.95 * alpha})` : rgba(t > 0.45 ? light : deep, (0.55 + rand() * 0.4) * alpha);
      ctx.beginPath();
      ctx.arc((rand() - 0.5) * w, rand() * len, Math.max(0.6, w * (0.014 + rand() * 0.024)), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (d === "marble") {
    ctx.lineCap = "round";
    for (let i = 0; i < 4; i++) {
      ctx.strokeStyle = rgba(acc, (i === 0 ? 0.85 : 0.45) * alpha);
      ctx.lineWidth = Math.max(0.6, w * (i === 0 ? 0.045 : 0.022));
      ctx.beginPath();
      let x = (rand() - 0.5) * w;
      let y = -w * 0.1;
      ctx.moveTo(x, y);
      while (y < len + w * 0.1) {
        const nx = x + (rand() - 0.5) * w * 0.55;
        const ny = y + len * (0.15 + rand() * 0.2);
        ctx.quadraticCurveTo(x + (rand() - 0.5) * w * 0.6, (y + ny) / 2, nx, ny);
        x = nx;
        y = ny;
      }
      ctx.stroke();
    }
  } else if (d === "half-moon") {
    ctx.fillStyle = rgba(acc, alpha);
    ctx.beginPath();
    ctx.ellipse(0, w * 0.02, w * 0.36, Math.min(len * 0.28, w * 0.34), 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (d === "dots") {
    ctx.fillStyle = rgba(acc, alpha);
    const r = w * 0.075;
    const gap = w * 0.27;
    for (let y = gap * 0.6, row = 0; y < len; y += gap * 0.85, row++) {
      for (let x = -w / 2 + (row % 2 ? gap * 0.5 : 0); x < w / 2 + gap; x += gap) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (d === "hearts") {
    ctx.fillStyle = rgba(acc, alpha);
    heart(ctx, 0, len * 0.55, w * 0.32);
    ctx.fillStyle = rgba(acc, 0.75 * alpha);
    heart(ctx, w * 0.22, len * 0.22, w * 0.12);
  } else if (d === "stars") {
    ctx.fillStyle = rgba(acc, alpha);
    star(ctx, 0, len * 0.55, w * 0.22, rand());
    star(ctx, -w * 0.22, len * 0.25, w * 0.08, rand());
    star(ctx, w * 0.2, len * 0.82, w * 0.07, rand());
  } else if (d === "leopard") {
    const count = Math.round(Math.max(5, len / (w * 0.12)));
    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * w;
      const y = rand() * len;
      const s = w * (0.07 + rand() * 0.06);
      ctx.fillStyle = rgba(mix(acc, base, 0.35), alpha);
      ctx.beginPath();
      ctx.ellipse(x, y, s, s * 0.8, rand() * 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba(mix(acc, BLACK, 0.5), alpha);
      ctx.lineWidth = Math.max(0.6, s * 0.4);
      ctx.beginPath();
      const a0 = rand() * 6;
      ctx.arc(x, y, s * 1.15, a0, a0 + 3.4);
      ctx.stroke();
    }
  } else if (d === "swirl") {
    ctx.strokeStyle = rgba(acc, alpha);
    ctx.lineWidth = Math.max(0.8, w * 0.07);
    ctx.lineCap = "round";
    for (let i = 0; i < 2; i++) {
      ctx.beginPath();
      const x0 = (i ? 0.3 : -0.35) * w;
      ctx.moveTo(x0, -w * 0.1);
      ctx.bezierCurveTo(x0 + w * 0.6, len * 0.3, x0 - w * 0.6, len * 0.6, x0 + w * (i ? -0.1 : 0.25), len * 1.05);
      ctx.stroke();
    }
  } else if (d === "gem") {
    // One stone near the cuticle with a sparkle.
    const r = w * 0.16;
    const y = len * 0.3;
    const g = ctx.createRadialGradient(-r * 0.3, y - r * 0.3, r * 0.1, 0, y, r);
    g.addColorStop(0, `rgba(255,255,255,${alpha})`);
    g.addColorStop(0.45, rgba(acc, alpha));
    g.addColorStop(1, rgba(mix(acc, BLACK, 0.5), alpha));
    ctx.fillStyle = g;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 + Math.PI / 8;
      ctx.lineTo(Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255,255,255,${0.9 * alpha})`;
    star(ctx, r * 0.35, y - r * 0.35, r * 0.35);
  }
}

function shade(ctx, w, len, look, rand, fast) {
  const base = hexToRgb(look.color);
  const dark = luma(base) < 0.2;
  const finish = look.finish || "gloss";
  const sideDark = finish === "matte" ? 0.22 : finish === "metallic" ? 0.5 : 0.38;

  // Curved nail: darker toward both sides.
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, `rgba(0,0,0,${sideDark})`);
  g.addColorStop(0.22, `rgba(0,0,0,${sideDark * 0.2})`);
  g.addColorStop(0.5, "rgba(0,0,0,0)");
  g.addColorStop(0.8, `rgba(0,0,0,${sideDark * 0.26})`);
  g.addColorStop(1, `rgba(0,0,0,${sideDark + 0.02})`);
  fill(ctx, w, len, g);
  // A little darker where the polish meets the cuticle.
  const c = ctx.createLinearGradient(0, 0, 0, Math.min(len, w) * 0.35);
  c.addColorStop(0, "rgba(0,0,0,0.22)");
  c.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = c;
  ctx.fillRect(-w, -w, w * 2, w * 1.4);

  if (finish === "matte") {
    // Flat, soft light and a fine grain; no shine.
    fill(ctx, w, len, "rgba(255,255,255,0.07)");
    if (!fast) {
      for (let i = 0; i < 60; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.04 + rand() * 0.05})`;
        ctx.fillRect((rand() - 0.5) * w, rand() * len, w * 0.02, w * 0.02);
      }
    }
    return;
  }
  if (finish === "pearl") {
    const p = ctx.createLinearGradient(-w / 2, 0, w / 2, len);
    p.addColorStop(0, "rgba(255,220,240,0)");
    p.addColorStop(0.35, "rgba(255,230,245,0.35)");
    p.addColorStop(0.55, "rgba(215,235,255,0.3)");
    p.addColorStop(0.8, "rgba(255,245,220,0.2)");
    p.addColorStop(1, "rgba(255,255,255,0)");
    fill(ctx, w, len, p);
  }
  if (finish === "shimmer") {
    const count = Math.round(Math.max(30, (w * len) / 7));
    for (let i = 0; i < count; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + rand() * 0.55})`;
      ctx.fillRect((rand() - 0.5) * w, rand() * len, Math.max(0.5, w * 0.018), Math.max(0.5, w * 0.018));
    }
  }
  if (finish === "metallic") {
    const m = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
    m.addColorStop(0.25, "rgba(255,255,255,0)");
    m.addColorStop(0.38, "rgba(255,255,255,0.55)");
    m.addColorStop(0.46, "rgba(255,255,255,0.1)");
    m.addColorStop(0.62, "rgba(255,255,255,0.3)");
    m.addColorStop(0.75, "rgba(255,255,255,0)");
    fill(ctx, w, len, m);
  }

  // Gloss: long soft highlight down one side, and a brighter streak inside it.
  const strong = finish === "jelly" || finish === "metallic" ? 1.15 : 1;
  ctx.save();
  if (!fast) ctx.filter = `blur(${Math.max(0.6, w * 0.06).toFixed(2)}px)`;
  ctx.fillStyle = `rgba(255,255,255,${(dark ? 0.32 : 0.42) * strong * (fast ? 0.6 : 1)})`;
  ctx.beginPath();
  ctx.ellipse(-w * 0.2, len * 0.5, w * 0.09, len * 0.34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = `rgba(255,255,255,${Math.min(0.85, (dark ? 0.5 : 0.6) * strong)})`;
  ctx.beginPath();
  ctx.ellipse(-w * 0.2, len * 0.46, w * 0.03, len * 0.22, 0, 0, Math.PI * 2);
  ctx.fill();
}

/** Total painted length for a nail with this look (cuticle to free edge). */
export function nailLength(nail, look) {
  const extra = NAIL_LENGTHS.find((l) => l.id === look.length)?.extra ?? 0;
  return nail.length + nail.bone * extra;
}

/**
 * Where a nail is painted, after the look's sliders and that nail's own nudges.
 * edit: { dx, dy (share of nail length, across and along), scale, rot (radians), hidden }
 */
export function placeNail(nail, look, edit = {}) {
  const scale = edit.scale || 1;
  const w = nail.width * (look.size || 1) * scale;
  const len = nailLength(nail, look) * scale;
  const along = ((look.reach || 0) + (edit.dy || 0)) * nail.length;
  const across = (edit.dx || 0) * nail.length;
  const x = nail.base.x + nail.dir.x * along - nail.dir.y * across;
  const y = nail.base.y + nail.dir.y * along + nail.dir.x * across;
  const angle = Math.atan2(nail.dir.y, nail.dir.x) - Math.PI / 2 + (edit.rot || 0);
  return { x, y, w, len, angle };
}

/**
 * Paints the nails.
 * nails: from getNails(), each with a `key`; looks: one look, or (nail, index) => look for that nail;
 * edits: { [key]: edit }; source: the photo or video frame (for the real light on the nail);
 * opts: { fast: true } skips the costly blurs (live camera); selected: key of the nail to outline.
 */
export function drawNails(ctx, nails, looks, source, edits = {}, opts = {}) {
  const { fast = false, selected = null } = opts;
  nails.forEach((nail, i) => {
    const edit = edits[nail.key] || {};
    if (edit.hidden || nail.facing <= 0.02 || nail.width < 2) return;
    const look = typeof looks === "function" ? looks(nail, i) : looks;
    const { x, y, w, len, angle } = placeNail(nail, look, edit);
    const a = Math.min(1, nail.facing);
    const jelly = look.finish === "jelly" ? 0.72 : 1;

    ctx.save();
    ctx.globalAlpha = a;
    ctx.translate(x, y);
    ctx.rotate(angle);

    // Soft shadow under the polish, so it sits on the finger.
    if (!fast) {
      ctx.save();
      ctx.filter = `blur(${Math.max(0.5, w * 0.05).toFixed(2)}px)`;
      ctx.fillStyle = "rgba(40,10,10,0.28)";
      nailPath(ctx, w * 1.04, len * 1.01, look.shape);
      ctx.fill();
      ctx.restore();
    }

    nailPath(ctx, w, len, look.shape);
    ctx.clip();
    fillDesign(ctx, w, len, look, (i + 1) * 7919, jelly);
    // The photo's own light and texture, blended over the polish.
    if (source && !fast) {
      ctx.save();
      ctx.rotate(-angle);
      ctx.translate(-x, -y);
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = (look.finish === "jelly" ? 0.5 : 0.35) * a;
      ctx.drawImage(source, 0, 0);
      ctx.restore();
    }
    shade(ctx, w, len, look, rng((i + 3) * 104729), fast);
    ctx.restore();

    // Thin edge line, and a dashed ring around the nail being edited.
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.globalAlpha = 0.2 * a;
    ctx.lineWidth = Math.max(0.6, w * 0.035);
    ctx.strokeStyle = "rgba(30,10,12,0.8)";
    nailPath(ctx, w, len, look.shape);
    ctx.stroke();
    if (selected === nail.key) {
      ctx.globalAlpha = 1;
      ctx.setLineDash([Math.max(2, w * 0.12), Math.max(2, w * 0.08)]);
      ctx.lineWidth = Math.max(1.5, w * 0.06);
      ctx.strokeStyle = "#ffffff";
      ctx.translate(0, -len * 0.1);
      nailPath(ctx, w * 1.3, len * 1.2, look.shape);
      ctx.stroke();
    }
    ctx.restore();
  });
}

/** Key of the nail whose painted centre is closest to (x, y), within reach; or null. */
export function nailAt(nails, looks, edits, x, y) {
  let best = null;
  let bestD = Infinity;
  nails.forEach((nail, i) => {
    if (nail.facing <= 0.02) return;
    const look = typeof looks === "function" ? looks(nail, i) : looks;
    const p = placeNail(nail, look, edits[nail.key] || {});
    const cx = p.x - Math.sin(p.angle) * p.len * 0.5;
    const cy = p.y + Math.cos(p.angle) * p.len * 0.5;
    const d = Math.hypot(cx - x, cy - y);
    if (d < bestD && d < Math.max(p.w, p.len) * 1.2) {
      bestD = d;
      best = nail.key;
    }
  });
  return best;
}

/** A small picture of a look on one nail, for buttons (a data URL). */
export function lookSwatch(look, size = 64) {
  const c = document.createElement("canvas");
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const nail = { base: { x: size / 2, y: size * 0.1 }, dir: { x: 0, y: 1 }, length: size * 0.6, bone: size * 0.3, width: size * 0.46, facing: 1, key: "s" };
  drawNails(ctx, [nail], look, null);
  return c.toDataURL("image/png");
}

/** Small dots on the hand points, for checking detection (?debug=1). */
export function drawHandPoints(ctx, hands, w, h) {
  ctx.save();
  hands.forEach((pts) => {
    pts.forEach((p, i) => {
      ctx.fillStyle = [4, 8, 12, 16, 20].includes(i) ? "#00e0ff" : "#ffe14d";
      ctx.beginPath();
      ctx.arc(p.x * w, p.y * h, Math.max(1.5, w / 400), 0, Math.PI * 2);
      ctx.fill();
    });
  });
  ctx.restore();
}
