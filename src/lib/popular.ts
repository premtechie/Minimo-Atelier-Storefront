import type { Product } from "./types";

/**
 * Home page "Trending this week" and "Best sellers", most first.
 *
 * Snapshot of the shop's paid bills on 4 Dec 2026, for the home page redesign
 * prototype: trending is units sold in the last 14 days, best sellers is the
 * number of separate orders a product was in. Before this ships, the admin's
 * storefront API should send these lists so they update by themselves.
 */
export const TRENDING = ["LUNCH-004", "ROU-002", "DIARY-006", "ARTS-003", "PACK-006", "PENS-002", "KEYC-008", "HAIRT-004", "BRAC-004", "CLAW-011", "BOTT-015", "CLAW-009", "EARR-031", "ERAS-006", "SOAP-001", "SQUI-005", "TRAD-001", "BOTT-007", "CLAW-007", "CLAW-012"];
export const BEST = ["SQUI-002", "KEYC-002", "CLAW-009", "KEYC-008", "DIARY-004", "FING-001", "LUNCH-004", "BIKE-001", "BRAC-004", "EARR-028", "LEDT-001", "BOTT-007", "CLAW-011", "CLAW-012", "DIARY-002", "DIARY-006", "FIDG-001", "FIDG-002", "HAIR-009", "HAIR-016"];

/** The listed products a shopper can buy now and that have a photo, in list order. */
export function pick(skus: string[], bySku: Map<string, Product>, n = 8) {
  return skus.flatMap((s) => {
    const p = bySku.get(s);
    return p && p.availability !== "out_of_stock" && p.photoUrl ? [p] : [];
  }).slice(0, n);
}
