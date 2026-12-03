import type { NextRequest } from "next/server";
import { bad, readBody, relay } from "@/lib/orders-server";

// POST /api/checkout/magic/verify {token, razorpay_order_id,
// razorpay_payment_id, razorpay_signature} → {outcome, order} once the shop's
// admin has checked the payment with Razorpay and made the order.
export async function POST(req: NextRequest) {
  const b = await readBody(req);
  if (!b) return bad();
  const s = (k: string) => String(b[k] ?? "").slice(0, 200);
  return relay("/checkout/magic/verify", {
    token: s("token"),
    razorpay_order_id: s("razorpay_order_id"),
    razorpay_payment_id: s("razorpay_payment_id"),
    razorpay_signature: s("razorpay_signature"),
  });
}
