import { describe, expect, it } from "vitest";
import { toProduct } from "@/lib/store";
import { addLine, type CartLine } from "@/lib/cart";
import type { ApiProduct } from "@/lib/types";

const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const base: ApiProduct = {
  sku: "DIAR-001", name: "Habit Tracker", category: "Diaries", category_slug: "diaries", photo_version: 5, price: 150, mrp: null,
  percent_off: 0, you_save: 0, availability: "in_stock", left: null, material: null, is_new: false,
};

describe("product variants on the website", () => {
  it("splits the product's own photos from each variant's", () => {
    const p = toProduct({
      ...base,
      more_photos: [`${id(1)}-1`, `${id(2)}-1`, `${id(3)}-1`],
      variant_option: "Colour",
      variants: [
        { name: "Blue", swatch: "#3B82F6", available: true, photos: [`${id(2)}-1`] },
        { name: "Pink", swatch: null, available: false, photos: [`${id(3)}-1`] },
      ],
    });
    expect(p.morePhotoUrls).toHaveLength(3);
    expect(p.ownPhotoUrls).toEqual([`/img/diar-001/${id(1)}?v=1`]);
    expect(p.variantList.map((v) => [v.name, v.available, v.photoUrls])).toEqual([
      ["Blue", true, [`/img/diar-001/${id(2)}?v=1`]],
      ["Pink", false, [`/img/diar-001/${id(3)}?v=1`]],
    ]);
  });

  it("works with an older admin that sends no variants", () => {
    const p = toProduct({ ...base, more_photos: [`${id(1)}-1`] });
    expect(p.variantList).toEqual([]);
    expect(p.ownPhotoUrls).toEqual(p.morePhotoUrls);
  });

  it("keeps each variant on its own cart line", () => {
    const line = (detail: string, qty = 1): CartLine => ({ key: detail, kind: "product", ref: "DIAR-001", name: "Habit Tracker", price: 150, qty, image: null, parts: [{ sku: "DIAR-001", qty: 1 }], detail });
    let cart = addLine([], line("Colour: Blue"));
    cart = addLine(cart, line("Colour: Pink"));
    cart = addLine(cart, line("Colour: Blue", 2));
    expect(cart.map((l) => [l.detail, l.qty])).toEqual([
      ["Colour: Blue", 3],
      ["Colour: Pink", 1],
    ]);
  });
});
