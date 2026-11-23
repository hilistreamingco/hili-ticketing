/** The colour blocks used on cards, posters and feature tiles. */
export const BLOCKS = ["#e3c25b", "#c8503a", "#0fa397", "#8a3fa8", "#f26a1b"] as const;

export function blockFor(key: string): string {
  let h = 0;
  for (let i = 0; i < key.length; i++) h = (h * 31 + key.charCodeAt(i)) >>> 0;
  return BLOCKS[h % BLOCKS.length];
}

/** A darker shade of a #rrggbb colour, for gradients. */
export function shade(hex: string, amount = 0.42): string {
  const m = /^#([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#1a1208";
  const n = parseInt(m[1], 16);
  const f = (v: number) => Math.round(v * (1 - amount)).toString(16).padStart(2, "0");
  return `#${f((n >> 16) & 255)}${f((n >> 8) & 255)}${f(n & 255)}`;
}
