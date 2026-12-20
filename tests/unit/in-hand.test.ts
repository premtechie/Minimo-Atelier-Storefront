import { describe, expect, it } from "vitest";
import { toProduct } from "@/lib/store";
import { inHandPicks } from "@/components/in-hand";
import type { ApiProduct } from "@/lib/types";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const base: ApiProduct = {
  sku: "BOTT-030", name: "Gym Shaker", category: "Bottle", category_slug: "bottle", photo_version: 5, price: 1499, mrp: null,
  percent_off: 0, you_save: 0, availability: "in_stock", left: null, material: null, is_new: false,
};

describe("in-hand photos", () => {
  it("serves them from this site, apart from the product's other photos", () => {
    const p = toProduct({ ...base, more_photos: [`${id(1)}-1`], in_hand: [`${id(2)}-7`, "bad"] });
    expect(p.inHandUrls).toEqual([`/img/bott-030/${id(2)}?v=7`]);
    expect(p.morePhotoUrls).toEqual([`/img/bott-030/${id(1)}?v=1`]);
    // An older admin sends none.
    expect(toProduct(base).inHandUrls).toEqual([]);
  });

  it("picks one photo per product first, in the given order, up to the limit", () => {
    const a = toProduct({ ...base, sku: "BOTT-001", in_hand: [`${id(1)}-1`, `${id(2)}-1`] });
    const b = toProduct({ ...base, sku: "BOTT-002" });
    const c = toProduct({ ...base, sku: "BOTT-003", in_hand: [`${id(3)}-1`] });
    expect(inHandPicks([a, b, c]).map((x) => x.p.sku)).toEqual(["BOTT-001", "BOTT-003", "BOTT-001"]);
    expect(inHandPicks([a, b, c], 2).map((x) => x.src)).toEqual([a.inHandUrls[0], c.inHandUrls[0]]);
    expect(inHandPicks([b])).toEqual([]);
  });
});
