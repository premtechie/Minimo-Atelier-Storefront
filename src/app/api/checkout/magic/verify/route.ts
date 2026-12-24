import type { NextRequest } from "next/server";
import { orderPurchase, sendPurchase } from "@/lib/meta-capi";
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
  }, async (data) => {
    // A made and paid order also goes to Meta from here (lib/meta-capi.ts); a refund doesn't.
    if (data.outcome === "refunded") return;
    const p = orderPurchase(data.order, { paid: true });
    if (p) await sendPurchase(req, p);
  });
}
