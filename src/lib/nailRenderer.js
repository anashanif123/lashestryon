// Paints nail polish on a canvas: shape, colour, design, shading and gloss.
// Drawing is in image pixels; the caller sets any view transform first.

export const NAIL_SHAPES = [
  { id: "round", name: "Round" },
  { id: "square", name: "Square" },
  { id: "almond", name: "Almond" },
  { id: "coffin", name: "Coffin" },
];

export const NAIL_LENGTHS = [
  { id: "short", name: "Short", extra: 0 },
  { id: "medium", name: "Medium", extra: 0.28 },
  { id: "long", name: "Long", extra: 0.6 },
];

export const NAIL_DESIGNS = [
  { id: "solid", name: "Solid" },
  { id: "french", name: "French tip" },
  { id: "ombre", name: "Ombré" },
  { id: "glitter", name: "Glitter" },
  { id: "chrome", name: "Chrome" },
];

export const NAIL_COLORS = [
  { id: "classic-red", name: "Classic red", hex: "#b3121f" },
  { id: "cherry", name: "Cherry", hex: "#d0263a" },
  { id: "burgundy", name: "Burgundy", hex: "#5e0f1f" },
  { id: "berry", name: "Berry", hex: "#8a1f4f" },
  { id: "hot-pink", name: "Hot pink", hex: "#e23d8b" },
  { id: "ballet-pink", name: "Ballet pink", hex: "#f2c4c8" },
  { id: "nude", name: "Nude", hex: "#d9a99a" },
  { id: "mocha", name: "Mocha", hex: "#7a4e3b" },
  { id: "coral", name: "Coral", hex: "#f26b5b" },
  { id: "peach", name: "Peach", hex: "#f7a88a" },
  { id: "lilac", name: "Lilac", hex: "#b9a2d8" },
  { id: "baby-blue", name: "Baby blue", hex: "#9cc6ea" },
  { id: "navy", name: "Navy", hex: "#1d2b55" },
  { id: "sage", name: "Sage", hex: "#9bb39a" },
  { id: "milky-white", name: "Milky white", hex: "#f3efe9" },
  { id: "black", name: "Black", hex: "#141214" },
  { id: "gold", name: "Gold", hex: "#c9a14a" },
];

export const DEFAULT_LOOK = {
  color: "#b3121f",
  design: "solid",
  shape: "round",
  length: "short",
  gloss: true,
  size: 1, // width scale
  reach: 0, // moves the nail toward the tip (+) or the knuckle (-), share of the nail length
};

// ---------- colour helpers ----------
function hexToRgb(hex) {
  const v = parseInt(String(hex).replace("#", ""), 16);
  return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
}
const rgba = ([r, g, b], a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const luma = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

// Small seeded random numbers, so glitter does not jump on every redraw.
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
function nailPath(ctx, w, len, shape) {
  const hw = w / 2;
  const c = w * 0.2; // cuticle curve: corners sit this far past the middle of the cuticle
  const k = 0.5523;
  ctx.beginPath();
  ctx.moveTo(-hw, c);
  ctx.bezierCurveTo(-hw, -c / 3, hw, -c / 3, hw, c);
  if (shape === "square") {
    const r = Math.min(w * 0.16, len * 0.3);
    ctx.lineTo(hw, len - r);
    ctx.quadraticCurveTo(hw, len, hw - r, len);
    ctx.lineTo(-hw + r, len);
    ctx.quadraticCurveTo(-hw, len, -hw, len - r);
  } else if (shape === "almond") {
    const sy = Math.max(c, len * 0.42);
    ctx.lineTo(hw, sy);
    ctx.bezierCurveTo(hw, sy + (len - sy) * 0.55, w * 0.14, len * 0.97, 0, len);
    ctx.bezierCurveTo(-w * 0.14, len * 0.97, -hw, sy + (len - sy) * 0.55, -hw, sy);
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
    // round
    const r = Math.min(w * 0.46, Math.max(len - c, w * 0.2));
    ctx.lineTo(hw, len - r);
    ctx.bezierCurveTo(hw, len - r + r * k, hw * k, len, 0, len);
    ctx.bezierCurveTo(-hw * k, len, -hw, len - r + r * k, -hw, len - r);
  }
  ctx.closePath();
}

function fillDesign(ctx, w, len, look, seed) {
  const base = hexToRgb(look.color);
  const nude = [242, 214, 205];
  ctx.globalCompositeOperation = "source-over";
  if (look.design === "french") {
    ctx.fillStyle = rgba(nude, 0.9);
    ctx.fillRect(-w, -w, w * 2, len + w * 2);
    // Tip in the chosen colour (white looks classic), with a curved "smile line".
    const tipStart = len - Math.max(len * 0.3, w * 0.32);
    ctx.fillStyle = rgba(base, 1);
    ctx.beginPath();
    ctx.moveTo(-w, tipStart - w * 0.18);
    ctx.quadraticCurveTo(0, tipStart + w * 0.22, w, tipStart - w * 0.18);
    ctx.lineTo(w, len + w);
    ctx.lineTo(-w, len + w);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (look.design === "ombre") {
    const g = ctx.createLinearGradient(0, 0, 0, len);
    g.addColorStop(0, rgba(nude, 0.85));
    g.addColorStop(0.3, rgba(mix(nude, base, 0.25), 0.92));
    g.addColorStop(1, rgba(base, 1));
    ctx.fillStyle = g;
    ctx.fillRect(-w, -w, w * 2, len + w * 2);
    return;
  }
  if (look.design === "chrome") {
    const light = mix(base, [255, 255, 255], 0.75);
    const dark = mix(base, [0, 0, 0], 0.45);
    const g = ctx.createLinearGradient(-w / 2, 0, w / 2, len * 0.35);
    g.addColorStop(0, rgba(dark));
    g.addColorStop(0.28, rgba(base));
    g.addColorStop(0.45, rgba(light));
    g.addColorStop(0.55, rgba(mix(light, base, 0.3)));
    g.addColorStop(0.75, rgba(base));
    g.addColorStop(1, rgba(dark));
    ctx.fillStyle = g;
    ctx.fillRect(-w, -w, w * 2, len + w * 2);
    return;
  }
  ctx.fillStyle = rgba(base, 1);
  ctx.fillRect(-w, -w, w * 2, len + w * 2);
  if (look.design === "glitter") {
    const rand = rng(seed);
    const count = Math.round(Math.max(40, (w * len) / 5));
    const light = mix(base, [255, 255, 255], 0.8);
    const deep = mix(base, [0, 0, 0], 0.55);
    for (let i = 0; i < count; i++) {
      const x = (rand() - 0.5) * w;
      const y = rand() * len;
      const r = Math.max(0.6, w * (0.014 + rand() * 0.024));
      const t = rand();
      // Flakes catch the light differently: some bright, some dark, a few white sparks.
      ctx.fillStyle = t > 0.92 ? "rgba(255,255,255,0.95)" : rgba(t > 0.45 ? light : deep, 0.55 + rand() * 0.4);
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function shade(ctx, w, len, look) {
  const base = hexToRgb(look.color);
  const dark = luma(base) < 0.2;
  // Curved nail: darker toward both sides.
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, "rgba(0,0,0,0.38)");
  g.addColorStop(0.22, "rgba(0,0,0,0.08)");
  g.addColorStop(0.5, "rgba(0,0,0,0)");
  g.addColorStop(0.8, "rgba(0,0,0,0.1)");
  g.addColorStop(1, "rgba(0,0,0,0.4)");
  ctx.fillStyle = g;
  ctx.fillRect(-w, -w, w * 2, len + w * 2);
  // A little darker where the polish meets the cuticle.
  const c = ctx.createLinearGradient(0, 0, 0, Math.min(len, w) * 0.35);
  c.addColorStop(0, "rgba(0,0,0,0.22)");
  c.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = c;
  ctx.fillRect(-w, -w, w * 2, w * 1.4);

  if (look.gloss) {
    // Long soft highlight down one side, and a brighter streak inside it.
    ctx.save();
    ctx.filter = `blur(${Math.max(0.6, w * 0.06).toFixed(2)}px)`;
    ctx.fillStyle = `rgba(255,255,255,${dark ? 0.32 : 0.42})`;
    ctx.beginPath();
    ctx.ellipse(-w * 0.2, len * 0.5, w * 0.09, len * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = `rgba(255,255,255,${dark ? 0.5 : 0.6})`;
    ctx.beginPath();
    ctx.ellipse(-w * 0.2, len * 0.46, w * 0.03, len * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.fillRect(-w, -w, w * 2, len + w * 2);
  }
}

/** Total painted length for a nail with this look (cuticle to free edge). */
export function nailLength(nail, look) {
  const extra = NAIL_LENGTHS.find((l) => l.id === look.length)?.extra ?? 0;
  return nail.length + nail.bone * extra;
}

/**
 * Paints all nails of all hands.
 * nails: from getNails(); source: the photo (for the real light on the nail); look: DEFAULT_LOOK shape.
 */
export function drawNails(ctx, nails, look, source) {
  nails.forEach((nail, i) => {
    if (nail.facing <= 0.02 || nail.width < 2) return;
    const w = nail.width * (look.size || 1);
    const len = nailLength(nail, look);
    const shift = (look.reach || 0) * nail.length;
    const angle = Math.atan2(nail.dir.y, nail.dir.x) - Math.PI / 2;

    ctx.save();
    ctx.globalAlpha = Math.min(1, nail.facing);
    ctx.translate(nail.base.x + nail.dir.x * shift, nail.base.y + nail.dir.y * shift);
    ctx.rotate(angle);

    // Soft shadow under the polish, so it sits on the finger.
    ctx.save();
    ctx.filter = `blur(${Math.max(0.5, w * 0.05).toFixed(2)}px)`;
    ctx.fillStyle = "rgba(40,10,10,0.28)";
    nailPath(ctx, w * 1.04, len * 1.01, look.shape);
    ctx.fill();
    ctx.restore();

    // Draw the polish on a layer, so the edge can be softened a touch.
    nailPath(ctx, w, len, look.shape);
    ctx.clip();
    fillDesign(ctx, w, len, look, (i + 1) * 7919);
    // The photo's own light and texture, blended over the polish.
    if (source) {
      ctx.save();
      ctx.rotate(-angle);
      ctx.translate(-(nail.base.x + nail.dir.x * shift), -(nail.base.y + nail.dir.y * shift));
      ctx.globalCompositeOperation = "soft-light";
      ctx.globalAlpha = 0.35 * Math.min(1, nail.facing);
      ctx.drawImage(source, 0, 0);
      ctx.restore();
    }
    shade(ctx, w, len, look);
    ctx.restore();

    // Thin edge line.
    ctx.save();
    ctx.globalAlpha = 0.2 * Math.min(1, nail.facing);
    ctx.translate(nail.base.x + nail.dir.x * shift, nail.base.y + nail.dir.y * shift);
    ctx.rotate(angle);
    ctx.lineWidth = Math.max(0.6, w * 0.035);
    ctx.strokeStyle = "rgba(30,10,12,0.8)";
    nailPath(ctx, w, len, look.shape);
    ctx.stroke();
    ctx.restore();
  });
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
