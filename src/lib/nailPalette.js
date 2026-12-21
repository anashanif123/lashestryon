// Polish colours, ready-made looks and skin-tone picks for the nail try-on.

export const NAIL_COLOR_GROUPS = [
  {
    name: "Reds",
    colors: [
      ["Classic red", "#b3121f"],
      ["Cherry", "#d0263a"],
      ["Cherry mocha", "#6b1a23"],
      ["Burgundy", "#5e0f1f"],
      ["Brick", "#9c3b2e"],
    ],
  },
  {
    name: "Pinks",
    colors: [
      ["Hot pink", "#e23d8b"],
      ["Berry", "#8a1f4f"],
      ["Rose", "#d98a9a"],
      ["Ballet pink", "#f2c4c8"],
      ["Strawberry milk", "#f6b8c4"],
    ],
  },
  {
    name: "Nudes",
    colors: [
      ["Nude", "#d9a99a"],
      ["Sand", "#e5c3a6"],
      ["Latte", "#c49a7c"],
      ["Mocha", "#7a4e3b"],
      ["Espresso", "#3d2620"],
    ],
  },
  {
    name: "Brights",
    colors: [
      ["Coral", "#f26b5b"],
      ["Peach", "#f7a88a"],
      ["Tangerine", "#f2762e"],
      ["Butter yellow", "#f3dd8a"],
      ["Lime", "#b8d94a"],
    ],
  },
  {
    name: "Cool",
    colors: [
      ["Lilac", "#b9a2d8"],
      ["Plum", "#5b2a55"],
      ["Baby blue", "#9cc6ea"],
      ["Cobalt", "#2747a8"],
      ["Navy", "#1d2b55"],
      ["Sage", "#9bb39a"],
      ["Emerald", "#0f6b4b"],
    ],
  },
  {
    name: "Neutrals",
    colors: [
      ["Milky white", "#f3efe9"],
      ["Grey", "#9a979a"],
      ["Black", "#141214"],
      ["Gold", "#c9a14a"],
      ["Silver", "#bfc3c8"],
    ],
  },
];

export const NAIL_COLORS = NAIL_COLOR_GROUPS.flatMap((g) => g.colors.map(([name, hex]) => ({ name, hex, group: g.name })));

export const colorName = (hex) =>
  NAIL_COLORS.find((c) => c.hex.toLowerCase() === String(hex).toLowerCase())?.name || "Custom colour";

// Ready-made looks (trends from nail salons and social media). accent: a different look on the ring fingers.
export const NAIL_LOOKS = [
  { id: "classic-red", name: "Classic red", look: { color: "#b3121f", design: "solid", finish: "gloss", shape: "almond", length: "medium" } },
  { id: "glazed-donut", name: "Glazed donut", look: { color: "#f3efe9", design: "chrome", finish: "pearl", shape: "almond", length: "medium" } },
  { id: "milky-french", name: "Milky French", look: { color: "#ffffff", design: "french", finish: "gloss", shape: "squoval", length: "medium" } },
  { id: "strawberry-milk", name: "Strawberry milk", look: { color: "#f6b8c4", design: "solid", finish: "jelly", shape: "round", length: "short" } },
  { id: "cherry-mocha", name: "Cherry mocha", look: { color: "#6b1a23", design: "solid", finish: "gloss", shape: "oval", length: "short" } },
  { id: "aura", name: "Aura nails", look: { color: "#b9a2d8", color2: "#f6b8c4", design: "aura", finish: "gloss", shape: "almond", length: "medium" } },
  { id: "velvet-cat-eye", name: "Velvet cat eye", look: { color: "#5e0f1f", color2: "#f2c4c8", design: "cat-eye", finish: "gloss", shape: "almond", length: "long" } },
  { id: "chrome-french", name: "Chrome French", look: { color: "#bfc3c8", design: "french", finish: "metallic", shape: "almond", length: "medium" } },
  { id: "marble", name: "White marble", look: { color: "#f3efe9", color2: "#9a979a", design: "marble", finish: "gloss", shape: "coffin", length: "long" } },
  { id: "leopard", name: "Leopard", look: { color: "#e5c3a6", color2: "#3d2620", design: "leopard", finish: "gloss", shape: "almond", length: "medium" } },
  { id: "sweetheart", name: "Sweetheart", look: { color: "#f2c4c8", color2: "#d0263a", design: "hearts", finish: "gloss", shape: "almond", length: "medium" }, accent: { design: "solid", color: "#d0263a" } },
  { id: "party-glitter", name: "Party glitter", look: { color: "#1d2b55", design: "solid", finish: "gloss", shape: "coffin", length: "long" }, accent: { design: "glitter", color: "#c9a14a" } },
  { id: "sage-moon", name: "Sage half moon", look: { color: "#9bb39a", color2: "#f3efe9", design: "half-moon", finish: "matte", shape: "squoval", length: "short" } },
  { id: "starry", name: "Starry night", look: { color: "#1d2b55", color2: "#c9a14a", design: "stars", finish: "shimmer", shape: "almond", length: "medium" } },
  { id: "matte-black", name: "Matte black", look: { color: "#141214", design: "solid", finish: "matte", shape: "stiletto", length: "long" } },
  { id: "butter", name: "Butter yellow", look: { color: "#f3dd8a", design: "solid", finish: "gloss", shape: "squoval", length: "short" } },
];

// Colours that tend to suit each undertone, as a starting point (a common salon rule of thumb, not a rule).
export const BY_UNDERTONE = {
  warm: ["Coral", "Tangerine", "Brick", "Gold", "Mocha", "Peach", "Emerald", "Butter yellow"],
  cool: ["Berry", "Cherry", "Lilac", "Cobalt", "Navy", "Silver", "Plum", "Ballet pink"],
  neutral: ["Classic red", "Nude", "Rose", "Sage", "Burgundy", "Latte", "Milky white", "Cherry mocha"],
};
export const BY_DEPTH = {
  fair: ["Ballet pink", "Strawberry milk", "Lilac"],
  medium: ["Classic red", "Latte", "Coral"],
  deep: ["Hot pink", "Gold", "Milky white", "Cobalt"],
};

/** Colours to suggest for a skin reading from readSkinTone(). */
export function colorsForSkin(skin) {
  if (!skin) return [];
  const names = [...BY_UNDERTONE[skin.undertone], ...BY_DEPTH[skin.depth]];
  const seen = new Set();
  return names
    .filter((n) => !seen.has(n) && seen.add(n))
    .map((n) => NAIL_COLORS.find((c) => c.name === n))
    .filter(Boolean)
    .slice(0, 8);
}
