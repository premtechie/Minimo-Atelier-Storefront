import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { bad, readBody, relay, tooMany } from "@/lib/orders-server";

// POST /api/orders/pay {number, token} → what Razorpay Checkout needs to take
// payment for one of the shopper's orders: the public key id and a Razorpay
// order for the amount the shop's admin worked out. No secret comes here.
export async function POST(req: NextRequest) {
  if (tooMany(req, 20, 10 * 60_000, "pay")) return NextResponse.json({ error: { code: "slow_down", message: "Too many tries from here. Please wait a few minutes." } }, { status: 429 });
  const b = await readBody(req);
  if (!b) return bad();
  return relay("/orders/pay", { number: String(b.number ?? ""), token: String(b.token ?? "") });
}
