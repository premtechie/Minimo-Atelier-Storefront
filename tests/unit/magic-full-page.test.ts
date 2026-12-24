import { describe, expect, it } from "vitest";
import { magicPrefill, readMagicReturn } from "@/lib/pay";

const store = (v: unknown) => {
  const m = new Map<string, string>([["minimo-magic-pending", JSON.stringify(v)]]);
  return { getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), m };
};

describe("Magic Checkout prefill and full-page returns", () => {
  it("prefills a signed-in shopper's number", () => {
    expect(magicPrefill({ phone: "9000000001", name: "Asha" })).toEqual({ contact: "+919000000001", name: "Asha" });
    expect(magicPrefill({ name: "Asha" })).toEqual({});
  });

  it("reads a paid return once, with the checkout's token", () => {
    const s = store({ token: "tok", order_id: "order_1" });
    const payment = { razorpay_payment_id: "pay_1", razorpay_order_id: "order_1", razorpay_signature: "sig" };
    const r = readMagicReturn(`#rzp=${encodeURIComponent(JSON.stringify(payment))}`, s);
    expect(r).toEqual({ token: "tok", outcome: "paid", payment });
    expect(s.m.size).toBe(0);
  });

  it("treats anything else as not paid, and ignores a cart with no return", () => {
    expect(readMagicReturn("#rzp=failed", store({ token: "tok" }))).toEqual({ token: "tok", outcome: "failed" });
    expect(readMagicReturn("", store({ token: "tok" }))).toBeNull();
    expect(readMagicReturn(`#rzp=${encodeURIComponent(JSON.stringify({ razorpay_payment_id: "p" }))}`, store({ token: "tok" }))?.outcome).toBe("failed");
  });
});
