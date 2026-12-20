import { describe, expect, it } from "vitest";
import { PAIR_GROUPS, pairCandidates } from "@/lib/pairings";
import { buildCatalogue, pairsFor } from "@/lib/store";
import type { ApiProduct } from "@/lib/types";

const p = (sku: string, o: Partial<ApiProduct> = {}): ApiProduct => ({
  sku, name: sku, category: "Bottle", category_slug: "bottle", photo_version: 1700000000, price: 100, mrp: null,
  percent_off: 0, you_save: 0, availability: "in_stock", left: null, material: null, is_new: false, ...o,
});

describe("goes well with", () => {
  it("pairs the gym shaker with a Stanley transit mug, not hair ties", () => {
    expect(pairCandidates("BOTT-030")[0]).toBe("BOTT-029");
    expect(pairCandidates("bott-030")).toEqual(pairCandidates("BOTT-030"));
  });

  it("gives a new product its category's pairings and lists no SKU twice", () => {
    expect(pairCandidates("EARR-999")).toEqual(PAIR_GROUPS.ethnicear);
    expect(pairCandidates("NOPE-1")).toEqual([]);
    for (const list of Object.values(PAIR_GROUPS)) expect(new Set(list).size).toBe(list.length);
  });

  it("shows the first three in stock and skips the product itself and sold-out picks", () => {
    const skus = ["BOTT-030", ...PAIR_GROUPS.gym, "HAIRT-004"];
    const store = buildCatalogue({ categories: [], products: skus.map((s) => p(s, s === "BOTT-032" ? { availability: "out_of_stock" } : {})) });
    const pairs = pairsFor(store, { skip: new Set(["BOTT-030"]), bags: 0, extras: 3, sku: "BOTT-030" });
    expect(pairs.map((x) => x.sku)).toEqual(["BOTT-029", "BOTT-011", "BOTT-023"]);
  });
});

describe("goes well with, festive", () => {
  it("pairs the saree pin with the festive set, not hair clips", () => {
    expect(pairCandidates("HAIR-001")).toEqual(PAIR_GROUPS.blouse);
  });
});
