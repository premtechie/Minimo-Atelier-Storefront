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
export const BOTTLE_SHIP = { short: "Ships in 24–36 h", long: "Ships in 24–36 hours" } as const;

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
