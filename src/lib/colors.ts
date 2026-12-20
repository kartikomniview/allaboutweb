// The simple colour names products use: the words Indian shoppers filter by on
// shopping apps ("Maroon", "Navy Blue", "Mustard", "Beige"), not designer shades.
// Photo detection picks from this same list (backend-api/src/detect.mjs keeps a copy:
// change both together), the product form offers it as swatches, and the store's
// Colour filter groups every product colour under one of these names.

import type { ProductColor } from "./adminProducts";

export type SimpleColor = { name: string; hex: string };

/** A product has 1 or 2 colours (3 or more is Multicolour). Detection keeps the same limit. */
export const MAX_PRODUCT_COLORS = 2;

/** In the order the form and the filter show them (warm to cool, then neutrals). */
export const SIMPLE_COLORS: readonly SimpleColor[] = [
  { name: "Red", hex: "#D32F2F" },
  { name: "Maroon", hex: "#7B1E2B" },
  { name: "Pink", hex: "#E91E78" },
  { name: "Orange", hex: "#F57C00" },
  { name: "Yellow", hex: "#FBC02D" },
  { name: "Mustard", hex: "#C9A227" },
  { name: "Green", hex: "#2E7D32" },
  { name: "Olive", hex: "#6B7A2E" },
  { name: "Blue", hex: "#1E63D6" },
  { name: "Navy Blue", hex: "#1B2A5A" },
  { name: "Sky Blue", hex: "#5DADE2" },
  { name: "Purple", hex: "#6A1B9A" },
  { name: "Brown", hex: "#6D4C30" },
  { name: "Beige", hex: "#D8C3A0" },
  { name: "Cream", hex: "#F3E9D2" },
  { name: "White", hex: "#FFFFFF" },
  { name: "Grey", hex: "#8A8F98" },
  { name: "Black", hex: "#1A1A1A" },
  { name: "Gold", hex: "#C8A13A" },
  { name: "Silver", hex: "#BFC4C9" },
  { name: "Multicolour", hex: "#808080" },
];

export const MULTICOLOUR = "Multicolour";

function rgb(hex: string) {
  const n = parseInt(hex.replace("#", "").slice(0, 6), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** A CSS background for a swatch: a rainbow for Multicolour, the hex otherwise. */
export const swatchBackground = (c: { name: string; hex: string }) =>
  c.name.toLowerCase().startsWith("multi")
    ? "conic-gradient(#D32F2F, #FBC02D, #2E7D32, #1E63D6, #6A1B9A, #D32F2F)"
    : c.hex;

/** A light swatch (white, cream, yellow…): a tick on it is drawn dark. */
export const isLightColor = (hex: string) => {
  const [r, g, b] = rgb(hex);
  return 0.299 * r + 0.587 * g + 0.114 * b > 170;
};

const byName = new Map(SIMPLE_COLORS.map((c) => [c.name.toLowerCase(), c]));
// Other words for a simple colour: spellings, shades, and wood and metal finishes.
const ALIASES: Record<string, string> = {
  gray: "Grey",
  charcoal: "Grey",
  slate: "Grey",
  ash: "Grey",
  navy: "Navy Blue",
  indigo: "Navy Blue",
  "light blue": "Sky Blue",
  teal: "Green",
  mint: "Green",
  "off white": "Cream",
  ivory: "Cream",
  wine: "Maroon",
  burgundy: "Maroon",
  rust: "Orange",
  blush: "Pink",
  golden: "Gold",
  brass: "Gold",
  chrome: "Silver",
  steel: "Silver",
  teak: "Brown",
  walnut: "Brown",
  wenge: "Brown",
  mahogany: "Brown",
  oak: "Brown",
  sheesham: "Brown",
  honey: "Brown",
  wood: "Brown",
  wooden: "Brown",
  mocha: "Brown",
  multicolor: MULTICOLOUR,
  "multi colour": MULTICOLOUR,
  "multi color": MULTICOLOUR,
  multi: MULTICOLOUR,
};

const lookup = (word: string) => byName.get(word) ?? byName.get(ALIASES[word]?.toLowerCase() ?? "");

// sRGB to CIE Lab, where distance matches how different two colours look.
function lab(hex: string): [number, number, number] {
  const [r, g, b] = rgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const y = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}

/**
 * The simple colour a product colour belongs to. By its name first: the whole name
 * ("Navy Blue"), then its words from the last ("Teak Brown" → Brown, "Dark Grey" → Grey,
 * "Walnut Polish" → Brown). A name without a colour word goes by its hex, to the
 * swatch that looks closest ("Honey" #C68B59 → Brown).
 */
export function colorFamily(color: ProductColor): SimpleColor {
  const name = color.name.trim().toLowerCase().replace(/-/g, " ");
  const whole = lookup(name);
  if (whole) return whole;
  const words = name.split(/\s+/);
  for (let i = words.length - 1; i >= 0; i--) {
    const match = (i > 0 && lookup(`${words[i - 1]} ${words[i]}`)) || lookup(words[i]);
    if (match) return match;
  }
  const [l, a, b] = lab(color.hex);
  let best = SIMPLE_COLORS[0];
  let bestDistance = Infinity;
  for (const c of SIMPLE_COLORS) {
    if (c.name === MULTICOLOUR) continue;
    const [l2, a2, b2] = lab(c.hex);
    const d = (l - l2) ** 2 + (a - a2) ** 2 + (b - b2) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      best = c;
    }
  }
  return best;
}
