import { describe, expect, it } from "vitest";
import { fillTo, pick, withCover } from "@/lib/popular";
import type { Product } from "@/lib/types";

const p = (o: Partial<Product>): Product =>
  ({ sku: "A", photoUrl: null, morePhotoUrls: [], variantList: [], availability: "in_stock", ...o }) as Product;

describe("home page product picks", () => {
  it("keeps the main photo when there is one", () => {
    expect(withCover(p({ photoUrl: "/img/a", morePhotoUrls: ["/img/a/1"] })).photoUrl).toBe("/img/a");
  });

  it("falls back to another photo, then a design photo", () => {
    expect(withCover(p({ morePhotoUrls: ["/img/a/1"] })).photoUrl).toBe("/img/a/1");
    expect(withCover(p({ variantList: [{ name: "Pink", swatch: null, available: true, photoUrls: ["/img/a/2"] }] })).photoUrl).toBe("/img/a/2");
    expect(withCover(p({})).photoUrl).toBeNull();
  });

  it("picks in list order, skipping missing, sold out and photo-less products", () => {
    const bySku = new Map([
      ["A", p({ sku: "A", morePhotoUrls: ["/img/a/1"] })],
      ["B", p({ sku: "B", photoUrl: "/img/b", availability: "out_of_stock" })],
      ["C", p({ sku: "C" })],
      ["D", p({ sku: "D", photoUrl: "/img/d" })],
    ]);
    expect(pick(["D", "X", "B", "C", "A"], bySku).map((x) => x.sku)).toEqual(["D", "A"]);
    expect(pick(["D", "A"], bySku, 1).map((x) => x.sku)).toEqual(["D"]);
  });

  it("tops the carousel up to five without repeats", () => {
    const x = (sku: string) => ({ sku });
    expect(fillTo(5, [x("A"), x("B")], [x("B"), x("C")], [x("D"), x("E"), x("F")]).map((p) => p.sku)).toEqual(["A", "B", "C", "D", "E"]);
    expect(fillTo(5, [x("A")], []).map((p) => p.sku)).toEqual(["A"]);
  });
});
