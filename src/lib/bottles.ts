import type { Product } from "./types";

/** The bottle carousel on the home page, in order. */
export const HERO_BOTTLES = ["BOTT-007", "BOTT-009", "BOTT-016", "BOTT-006", "GLASS-001"];

export const BOTTLE_TYPES = [
  { id: "all", label: "All" },
  { id: "tumbler", label: "1200 ml tumblers" },
  { id: "sipper", label: "Kids sippers" },
  { id: "glass", label: "Glass" },
  { id: "flask", label: "Flasks" },
  { id: "topper", label: "Toppers & charms" },
] as const;
export type BottleType = (typeof BOTTLE_TYPES)[number]["id"];

/** Bottles leave us faster than everything else, which is packed in 48 h. */
export const BOTTLE_SHIP = { short: "Ships in 24 h", long: "Ships in 24 hours" } as const;

const BOTTLE_CATS = new Set(["bottle", "glass-bottle", "glass-cup"]);

/** What kind of bottle a product is, or null when it isn't one. */
export function bottleType(p: Pick<Product, "category_slug" | "name" | "price">): Exclude<BottleType, "all"> | null {
  const n = p.name.toLowerCase();
  if (/straw cap|topper/.test(n)) return "topper";
  if (/flask|vacuum/.test(n) && (BOTTLE_CATS.has(p.category_slug) || p.category_slug === "lunch-and-kitchen")) return "flask";
  if (p.category_slug === "glass-bottle" || p.category_slug === "glass-cup") return "glass";
  if (!BOTTLE_CATS.has(p.category_slug)) return null;
  if (/sipper/.test(n)) return "sipper";
  if (/tumbler/.test(n) && p.price >= 500) return "tumbler";
  return "sipper";
}

/**
 * Our own front-on photos to draw a bottle's measurements on, with where the
 * bottle stands in each (in thousandths of the picture; a raised handle is not
 * part of the height).
 */
export type DimensionPic = { src: string; left: number; right: number; top: number; bottom: number };
export const DIMENSION_PICS: Record<string, DimensionPic> = {
  "BOTT-025": { src: "/art/dims/bott-025.webp", left: 365, right: 636, top: 192, bottom: 923 },
};

/** Our own close-ups of the parts a bottle is made of, by a word in the material's name. */
export type MaterialPics = Record<string, string>;
export const MATERIAL_PICS: Record<string, MaterialPics> = {
  "BOTT-025": { steel: "/art/parts/bott-025-steel.webp", silicone: "/art/parts/bott-025-straw.webp", plastic: "/art/parts/bott-025-lid.webp" },
};

/** The picture for "304 stainless steel" and the like, if the bottle has one. */
export const materialPic = (title: string, pics?: MaterialPics) => Object.entries(pics ?? {}).find(([word]) => title.toLowerCase().includes(word))?.[1];
