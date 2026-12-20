import { describe, expect, it } from "vitest";
import { csvField, feedCsv, feedRow } from "@/lib/meta-feed";
import type { Product } from "@/lib/types";

const base = {
  sku: "BOTT-021",
  name: "Kawaii Straw Sipper Insulated Bottle",
  category: "Bottles",
  material: "Steel",
  price: 899,
  mrp: 1398,
  availability: "in_stock",
  left: null,
  photoUrl: "/img/bott-021?v=1",
  morePhotoUrls: ["/img/bott-021/a?v=1", "/img/bott-021/b?v=2"],
} as unknown as Product;

describe("feedRow", () => {
  it("lists a product under its SKU, with the MRP as price and today's price as sale price", () => {
    const r = feedRow(base, "https://www.minimoatelier.in")!;
    expect(r.id).toBe("BOTT-021");
    expect(r.price).toBe("1398.00 INR");
    expect(r.sale_price).toBe("899.00 INR");
    expect(r.link).toBe("https://www.minimoatelier.in/product/bott-021");
    expect(r.image_link).toBe("https://www.minimoatelier.in/img/bott-021?v=1");
    expect(r.additional_image_link.split(",")).toHaveLength(2);
    expect(r.availability).toBe("in stock");
  });
  it("has no sale price without a higher MRP", () => {
    const r = feedRow({ ...base, mrp: null }, "https://x")!;
    expect(r.price).toBe("899.00 INR");
    expect(r.sale_price).toBe("");
  });
  it("marks sold-out products", () => {
    expect(feedRow({ ...base, availability: "out_of_stock" }, "https://x")!.availability).toBe("out of stock");
  });
  it("leaves out products without a photo", () => {
    expect(feedRow({ ...base, photoUrl: null }, "https://x")).toBeNull();
  });
});

describe("feedCsv", () => {
  it("writes a header and quotes fields with commas", () => {
    const csv = feedCsv([base, { ...base, sku: "X", photoUrl: null }], "https://x");
    const lines = csv.trim().split("\n");
    expect(lines[0].startsWith("id,title,description")).toBe(true);
    expect(lines).toHaveLength(2);
    expect(lines[1]).toContain('"https://x/img/bott-021/a?v=1,https://x/img/bott-021/b?v=2"');
  });
  it("escapes quotes", () => expect(csvField('a "b", c')).toBe('"a ""b"", c"'));
});
