import { describe, expect, it } from "vitest";
import { fullPageCheckout, hostedFields, readMagicReturn } from "@/lib/pay";

const store = (v: unknown) => {
  const m = new Map<string, string>([["minimo-magic-pending", JSON.stringify(v)]]);
  return { getItem: (k: string) => m.get(k) ?? null, removeItem: (k: string) => void m.delete(k), m };
};
const pay = { key_id: "rzp_live_x", order_id: "order_1", amount: 69900, currency: "INR" };

describe("full-page Magic Checkout on phones", () => {
  it("uses the full page on phones and touch screens, the pop-up on computers", () => {
    expect(fullPageCheckout({ matchMedia: () => ({ matches: true }) } as never)).toBe(true);
    expect(fullPageCheckout({ matchMedia: () => ({ matches: false }) } as never)).toBe(false);
  });

  it("sends Razorpay our Magic options and where to come back", () => {
    const f = Object.fromEntries(hostedFields(pay, "https://www.minimoatelier.in", "https://www.minimoatelier.in/cart", { phone: "9000000001", name: "Asha" }));
    expect(f).toMatchObject({
      "checkout[key]": "rzp_live_x",
      "checkout[order_id]": "order_1",
      "checkout[amount]": "69900",
      "checkout[one_click_checkout]": "true",
      "checkout[prefill][contact]": "+919000000001",
      "checkout[prefill][name]": "Asha",
      "url[callback]": "https://www.minimoatelier.in/api/checkout/magic/return",
      "url[cancel]": "https://www.minimoatelier.in/cart",
    });
    expect(Object.keys(Object.fromEntries(hostedFields(pay, "https://x.in", "https://x.in/cart")))).not.toContain("checkout[prefill][contact]");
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
