// Reads the skin colour on the back of the hand, between the knuckles and the wrist, to suggest
// polish colours. Light and camera change skin colour a lot, so this is a rough guide.

function srgbToLab([r, g, b]) {
  const lin = (c) => {
    c /= 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

/**
 * source: the photo canvas; hands: [{ landmarks }].
 * Returns { undertone: "warm" | "cool" | "neutral", depth: "fair" | "medium" | "deep", rgb } or null.
 */
export function readSkinTone(source, hands) {
  if (!source || !hands?.length) return null;
  const ctx = source.getContext("2d", { willReadFrequently: true });
  const w = source.width;
  const h = source.height;
  const samples = [];
  for (const { landmarks: L } of hands) {
    // Back of the hand: points between the wrist and the knuckles, and the middle of each finger.
    const spots = [
      [0, 9, 0.5], [0, 5, 0.55], [0, 13, 0.55], [0, 17, 0.5],
      [5, 6, 0.5], [9, 10, 0.5], [13, 14, 0.5], [17, 18, 0.5],
    ];
    const r = Math.max(2, Math.round(Math.hypot((L[5].x - L[9].x) * w, (L[5].y - L[9].y) * h) * 0.18));
    for (const [a, b, t] of spots) {
      const x = Math.round((L[a].x + (L[b].x - L[a].x) * t) * w);
      const y = Math.round((L[a].y + (L[b].y - L[a].y) * t) * h);
      if (x - r < 0 || y - r < 0 || x + r >= w || y + r >= h) continue;
      const d = ctx.getImageData(x - r, y - r, r * 2, r * 2).data;
      for (let i = 0; i < d.length; i += 4) samples.push([d[i], d[i + 1], d[i + 2]]);
    }
  }
  if (samples.length < 50) return null;
  // Drop shadows and shine: keep the middle of the brightness range.
  const lum = (p) => p[0] * 0.3 + p[1] * 0.59 + p[2] * 0.11;
  samples.sort((p, q) => lum(p) - lum(q));
  const mid = samples.slice(Math.floor(samples.length * 0.2), Math.ceil(samples.length * 0.8));
  const rgb = [0, 1, 2].map((k) => mid.reduce((s, p) => s + p[k], 0) / mid.length);
  const [L, A, B] = srgbToLab(rgb);
  if (A < -5) return null; // not skin-like (very green), e.g. wrong detection
  const hue = (Math.atan2(B, A) * 180) / Math.PI;
  const undertone = hue > 62 ? "warm" : hue < 50 ? "cool" : "neutral";
  const depth = L > 68 ? "fair" : L > 48 ? "medium" : "deep";
  return { undertone, depth, rgb: rgb.map(Math.round) };
}
