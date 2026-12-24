import { NextResponse } from "next/server";
import { getStore } from "@/lib/catalogue";
import { cartExtras } from "@/lib/store";

/*
 * GET /api/cart/extras: today's price and stock per product, and what to offer
 * beside the cart. The cart panel asks for it once per visit, when it first
 * opens. Made once and cached like the pages (refreshed at most once a
 * minute), so opening the panel doesn't run a function each time.
 */
export const dynamic = "force-static";
export const revalidate = 60;

export async function GET() {
  const store = await getStore();
  return NextResponse.json(store.ok ? cartExtras(store) : { items: {}, pairs: [] });
}
