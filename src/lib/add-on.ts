import type { AddOn } from "./cart";
import { productHref } from "./format";
import type { Product } from "./types";

/**
 * What a shopper may order of one product: what the admin says one order can
 * take, or with an older admin, a few left means exactly that many.
 */
export function stockCap(p: Pick<Product, "availability" | "left" | "max_qty">) {
  if (p.availability === "out_of_stock") return 0;
  if (typeof p.max_qty === "number") return Math.max(0, Math.floor(p.max_qty));
  if (p.availability === "few_left") return p.left ?? 1;
  return Infinity;
}

/** A product as an add-on: its price, stock and, when it has several, the colours or designs in stock. */
export function addOn(p: Product): AddOn {
  const cap = stockCap(p);
  const several = p.variantList.length > 1;
  return {
    sku: p.sku,
    name: p.name,
    price: p.price,
    mrp: p.mrp && p.mrp > p.price ? p.mrp : null,
    img: (p.photoUrl ?? p.art)!,
    href: productHref(p.sku),
    cap: Number.isFinite(cap) ? cap : null,
    bulk: p.sections.includes("return-gifts"),
    ...(p.category_slug === "gift-hampers" ? { hamper: true } : {}),
    option: several ? (p.variant_option ?? "Option") : null,
    choices: several ? p.variantList.filter((v) => v.available).map((v) => ({ name: v.name, img: v.photoUrls[0] ?? null })) : [],
  };
}
