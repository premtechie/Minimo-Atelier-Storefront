import { describe, expect, it } from "vitest";
import { buildCatalogue } from "@/lib/store";
import { COMBO_RATE, PACKS } from "@/lib/merch";
import { lineRate, lineTotal } from "@/lib/cart";
import type { ApiProduct } from "@/lib/types";

const p = (sku: string, price: number): ApiProduct => ({
  sku, name: sku, category: "Pencils", category_slug: "pencils", photo_version: null, price, mrp: null,
  percent_off: 0, you_save: 0, availability: "in_stock", left: null, material: null, is_new: false,
});

describe("return gift combos", () => {
  const combos = PACKS.filter((k) => k.combo);

  it("has a boys' and a girls' combo at each price point, each with 3 to 6 pieces and a wish tag", () => {
    expect(combos).toHaveLength(13);
    for (const point of ["₹99", "₹149", "₹199", "₹249", "₹299"]) {
      expect(combos.filter((k) => k.combo!.point === point).map((k) => k.combo!.for).sort()).toEqual(["Boys", "Girls"]);
    }
    for (const k of combos) {
      expect(k.items.length).toBeGreaterThanOrEqual(3);
      expect(k.items.length).toBeLessThanOrEqual(6);
      expect(k.tag).toBe("TAGS-001");
    }
    expect(new Set(PACKS.map((k) => k.id)).size).toBe(PACKS.length);
  });

  it("costs the items total, bag and tag included, less 10%", () => {
    const k = combos.find((x) => x.id === "little-hero-pack")!;
    const prices: Record<string, number> = { "PUZZ-001": 11, "STIC-001": 17, "PENCI-001": 34, "PUSH-001": 22, "ROU-002": 10, "TAGS-001": 10 };
    const store = buildCatalogue({ categories: [], products: Object.entries(prices).map(([s, v]) => p(s, v)) });
    const r = store.packs.find((x) => x.id === k.id)!;
    expect(r.gross).toBe(104);
    expect(r.price).toBe(94);
  });

  it("adds the combo 10% to the bulk discount in the cart, as the admin does", () => {
    expect(lineRate({ qty: 10, combo: true })).toBeCloseTo(COMBO_RATE);
    expect(lineRate({ qty: 15, combo: true })).toBeCloseTo(0.15);
    expect(lineRate({ qty: 25, combo: true })).toBeCloseTo(0.2);
    expect(lineTotal({ price: 104, qty: 10, combo: true })).toBeCloseTo(936);
    expect(lineRate({ qty: 10 })).toBe(0);
  });
});
