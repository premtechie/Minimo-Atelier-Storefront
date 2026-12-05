import type { Product } from "./types";

/**
 * Home page "Trending this week" and "Best sellers", most first.
 *
 * The admin sends the live lists (GET /storefront/popular, see getPopular in
 * catalogue.ts). These are the fallback: a snapshot of the shop's paid bills
 * on 4 Dec 2026, trending by units sold in the last 14 days and best sellers
 * by the number of separate orders a product was in.
 */
export const TRENDING = ["LUNCH-004", "ROU-002", "DIARY-006", "ARTS-003", "PACK-006", "PENS-002", "KEYC-008", "HAIRT-004", "BRAC-004", "CLAW-011", "BOTT-015", "CLAW-009", "EARR-031", "ERAS-006", "SOAP-001", "SQUI-005", "TRAD-001", "BOTT-007", "CLAW-007", "CLAW-012"];
export const BEST = ["SQUI-002", "KEYC-002", "CLAW-009", "KEYC-008", "DIARY-004", "FING-001", "LUNCH-004", "BIKE-001", "BRAC-004", "EARR-028", "LEDT-001", "BOTT-007", "CLAW-011", "CLAW-012", "DIARY-002", "DIARY-006", "FIDG-001", "FIDG-002", "HAIR-009", "HAIR-016"];

/**
 * The product with a cover photo: its main photo, or else its first other
 * photo. Some products only have design or extra photos, and the home page
 * should still show them rather than leave them out.
 */
export function withCover(p: Product): Product {
  if (p.photoUrl) return p;
  const cover = p.morePhotoUrls[0] ?? p.variantList.find((v) => v.photoUrls.length)?.photoUrls[0] ?? null;
  return cover ? { ...p, photoUrl: cover } : p;
}

/** The listed products a shopper can buy now and that have a photo, in list order. */
export function pick(skus: string[], bySku: Map<string, Product>, n = 8) {
  return skus.flatMap((s) => {
    const p = bySku.get(s);
    const c = p && withCover(p);
    return c && c.availability !== "out_of_stock" && c.photoUrl ? [c] : [];
  }).slice(0, n);
}

/** The first list topped up to n from the others, in order, without repeating a product. */
export function fillTo<T extends { sku: string }>(n: number, ...lists: T[][]): T[] {
  const out: T[] = [];
  for (const p of lists.flat()) {
    if (out.length >= n) break;
    if (!out.some((q) => q.sku === p.sku)) out.push(p);
  }
  return out;
}
