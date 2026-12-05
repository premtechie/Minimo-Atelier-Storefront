import { BOTTLE_TYPES, bottleType, type BottleType } from "./bottles";
import type { Product } from "./types";

/**
 * The collections the header menu links to. Groups are worked out from the
 * admin's category, so a new category lands in the right one by its name.
 */
export const GROUPS = {
  stationery: {
    title: "Stationery",
    desc: "Diaries, pens and little desk things.",
    re: /diar|planner|eraser|pen|pencil|sharpener|scale|sticker|stationery|art-suppl|crayon|highlight|sketch|file|book|tags|board|lcd|kids-learning/,
  },
  toys: {
    title: "Toys",
    desc: "Spinners, cars, LED toys and cards.",
    re: /toy|fidget|squish|spinner|puzzle|uno|cards|scope|bubble-gun|clay|binocular|pokemon|k-pop/,
  },
  "hair-jewellery": {
    title: "Hair & jewellery",
    desc: "Hair ties, claws, earrings, keychains and bracelets.",
    re: /hair|earring|necklace|bracelet|chain|charm|ring|band|clutcher|ruby|jewel|kajal|comb|mirror|goggle/,
  },
  "bags-home": {
    title: "Bags, lunch & home",
    desc: "Lunch boxes, jelly bags, pouches and lamps.",
    re: /bag|pouch|lunch|kitchen|lamp|home|wallet|suitcase|bank|fan|frame|idol|soap|box|glass-cup/,
  },
} as const;
export type Group = keyof typeof GROUPS;

export const COLLECTIONS = {
  bottles: { title: "Bottles & tumblers", eyebrow: "The bottle shop", desc: "1200 ml tumblers with handle and straw, cute sippers for school, glass bottles and flasks." },
  trending: { title: "Trending this week", eyebrow: "Selling fast", desc: "What is selling fastest in the store and online over the last four weeks." },
  "best-sellers": { title: "Best sellers", eyebrow: "In the most orders", desc: "Our customers' favourites, ranked by how many orders they've been in." },
  new: { title: "New in", eyebrow: "Just landed", desc: "Just arrived in the store." },
  ...Object.fromEntries(Object.entries(GROUPS).map(([k, g]) => [k, { title: g.title, eyebrow: "Shop", desc: g.desc }])),
  "under-99": { title: "Under ₹99", eyebrow: "Shop", desc: "Little things for party bags and desk drawers." },
} as Record<string, { title: string; eyebrow: string; desc: string }>;

/** Which header group a product belongs in, or null. Bottles are their own collection. */
export function groupOf(p: Pick<Product, "category_slug" | "name" | "price">): Group | null {
  if (bottleType(p)) return null;
  for (const [k, g] of Object.entries(GROUPS) as [Group, (typeof GROUPS)[Group]][]) if (g.re.test(p.category_slug)) return k;
  return null;
}

export function bottleTypeParam(v: string | undefined): BottleType {
  return BOTTLE_TYPES.some((t) => t.id === v) ? (v as BottleType) : "all";
}
