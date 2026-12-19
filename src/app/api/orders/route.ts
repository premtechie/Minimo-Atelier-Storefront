import { NextResponse, type NextRequest } from "next/server";
import { sessionOf } from "@/lib/account-server";
import { adSource, bad, readBody, relay, tooMany } from "@/lib/orders-server";

// POST /api/orders → places the shopper's order in the shop's admin.
// Prices are worked out there from the catalogue; only SKUs and counts go.
export async function POST(req: NextRequest) {
  if (tooMany(req)) return NextResponse.json({ error: { code: "slow_down", message: "Too many orders from here. Please wait a few minutes." } }, { status: 429 });
  const b = await readBody(req);
  if (!b) return bad();
  const { token, lines, delivery, address, pin, phone, updates, gift_note, coupon } = b;
  const source = adSource(b.source);
  // The signed-in shopper's session goes along, so the order is filed under their account.
  const session = sessionOf(req);
  return relay("/orders", { token, lines, delivery, address, pin, phone, updates: updates === true, gift_note, coupon, ...(source ? { source } : {}), ...(session ? { session } : {}) });
}
