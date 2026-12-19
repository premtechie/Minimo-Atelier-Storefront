import { NextResponse, type NextRequest } from "next/server";
import { sessionOf } from "@/lib/account-server";
import { adSource, bad, readBody, relay, tooMany } from "@/lib/orders-server";

// POST /api/checkout/magic {token, lines, gift_note?} → the Razorpay order the
// cart opens in Magic Checkout. Prices are worked out in the shop's admin from
// the catalogue; only SKUs, counts and picture links go.
export async function POST(req: NextRequest) {
  if (tooMany(req, 20, 10 * 60_000, "magic")) return NextResponse.json({ error: { code: "slow_down", message: "Too many tries from here. Please wait a few minutes." } }, { status: 429 });
  const b = await readBody(req);
  if (!b) return bad();
  const session = sessionOf(req);
  const source = adSource(b.source);
  return relay("/checkout/magic", { token: b.token, lines: b.lines, gift_note: b.gift_note, ...(source ? { source } : {}), ...(session ? { session } : {}) });
}
