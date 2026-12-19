// Main colours of an inspiration photo (a small k-means), to try them as polish.

export function photoColors(img, count = 6) {
  const size = 64;
  const c = document.createElement("canvas");
  const scale = size / Math.max(img.width || img.naturalWidth, img.height || img.naturalHeight);
  c.width = Math.max(1, Math.round((img.width || img.naturalWidth) * scale));
  c.height = Math.max(1, Math.round((img.height || img.naturalHeight) * scale));
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  const px = [];
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 200) px.push([d[i], d[i + 1], d[i + 2]]);
  if (!px.length) return [];
  let centers = Array.from({ length: count }, (_, k) => px[Math.floor(((k + 0.5) / count) * px.length)]);
  for (let iter = 0; iter < 10; iter++) {
    const sums = centers.map(() => [0, 0, 0, 0]);
    for (const p of px) {
      let best = 0;
      let bd = Infinity;
      centers.forEach((q, j) => {
        const dd = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2 + (p[2] - q[2]) ** 2;
        if (dd < bd) {
          bd = dd;
          best = j;
        }
      });
      const s = sums[best];
      s[0] += p[0];
      s[1] += p[1];
      s[2] += p[2];
      s[3]++;
    }
    centers = sums.map((s, j) => (s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : centers[j]));
    centers.counts = sums.map((s) => s[3]);
  }
  const counts = centers.counts || centers.map(() => 1);
  const hex = (v) => Math.round(v).toString(16).padStart(2, "0");
  return centers
    .map((q, j) => ({ hex: `#${hex(q[0])}${hex(q[1])}${hex(q[2])}`, n: counts[j] }))
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .filter((x, i, arr) => arr.findIndex((y) => y.hex === x.hex) === i)
    .map((x) => x.hex);
}
