import type { Product } from "./types";
import { productHref } from "./format";

/*
 * The product feed Meta's catalogue reads (Commerce Manager → Catalogue →
 * Data sources → scheduled feed, URL /meta-catalogue.csv). One row per product
 * the shop sells, with an ID that is its SKU: the same ID the pixel and the
 * Conversions API send as content_ids, so Meta links views, carts and orders
 * to the right product and can show catalogue ads.
 */

export const FEED_COLUMNS = ["id", "title", "description", "availability", "condition", "price", "sale_price", "link", "image_link", "additional_image_link", "brand", "product_type", "inventory"] as const;

const money = (n: number) => `${n.toFixed(2)} INR`;

/** A field as CSV: quoted when it holds a comma, quote or line break. */
export function csvField(v: string) {
  const s = v.replace(/\r?\n/g, " ");
  return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function feedRow(p: Product, site: string): Record<(typeof FEED_COLUMNS)[number], string> | null {
  if (!p.photoUrl || p.price <= 0) return null; // Meta needs a photo and a price
  const onSale = p.mrp !== null && p.mrp > p.price;
  const extra = p.morePhotoUrls.slice(0, 10).map((u) => site + u);
  return {
    id: p.sku.toUpperCase(),
    title: p.name.slice(0, 150),
    description: `${p.name} from Minimo Atelier, Hyderabad. ${p.category}${p.material ? `, ${p.material}` : ""}. Gift-wrapped with a card, ready in 48 hours. Pickup or delivery in Hyderabad, courier across India.`.slice(0, 5000),
    availability: p.availability === "out_of_stock" ? "out of stock" : "in stock",
    condition: "new",
    price: money(onSale ? p.mrp! : p.price),
    sale_price: onSale ? money(p.price) : "",
    link: site + productHref(p.sku),
    image_link: site + p.photoUrl,
    additional_image_link: extra.join(","),
    brand: "Minimo Atelier",
    product_type: p.category,
    inventory: p.availability === "out_of_stock" ? "0" : String(p.left ?? 10),
  };
}

export function feedCsv(products: Product[], site: string) {
  const rows = products.flatMap((p) => {
    const r = feedRow(p, site);
    return r ? [FEED_COLUMNS.map((c) => csvField(r[c])).join(",")] : [];
  });
  return [FEED_COLUMNS.join(","), ...rows].join("\n") + "\n";
}
