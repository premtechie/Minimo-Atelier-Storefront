import { NextResponse, type NextRequest } from "next/server";

/*
 * Razorpay's full-page Magic Checkout posts its result here when the shopper
 * finishes (see lib/pay.ts). This only hands the result to the cart, in the
 * part of the address after # (which never reaches a server or a log), and
 * the cart checks the payment with the shop exactly as the pop-up does. The
 * shop's webhook makes the order even if the shopper never gets back.
 */
const KEYS = ["razorpay_payment_id", "razorpay_order_id", "razorpay_signature"] as const;

export async function POST(req: NextRequest) {
  let paid: Record<string, string> | null = null;
  try {
    const form = await req.formData();
    const got = Object.fromEntries(KEYS.map((k) => [k, String(form.get(k) ?? "").slice(0, 200)]));
    if (KEYS.every((k) => /^[A-Za-z0-9_]+$/.test(got[k]))) paid = got;
  } catch {
    paid = null;
  }
  const hash = paid ? encodeURIComponent(JSON.stringify(paid)) : "failed";
  return NextResponse.redirect(new URL(`/cart#rzp=${hash}`, req.nextUrl.origin), { status: 303, headers: { "cache-control": "no-store" } });
}

/* Opened directly (or Razorpay's back link): just the cart. */
export function GET(req: NextRequest) {
  return NextResponse.redirect(new URL("/cart", req.nextUrl.origin), { status: 303 });
}
