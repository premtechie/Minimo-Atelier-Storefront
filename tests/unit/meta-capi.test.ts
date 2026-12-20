import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { fbcFor, orderPurchase, purchaseBody } = await import("@/lib/meta-capi");

const order = { number: "MA-1042", total: 931, paid_at: "2026-12-20T05:00:00Z", lines: [{ sku: "bott-021", qty: 2 }, { sku: "BAG-01", qty: 1 }] };

describe("orderPurchase", () => {
  it("reports a paid online order with its SKUs", () => {
    expect(orderPurchase(order, { paid: true })).toEqual({ orderNumber: "MA-1042", value: 931, items: 2, skus: ["bott-021", "BAG-01"], fbclid: undefined });
  });
  it("waits for payment on an online order", () => {
    expect(orderPurchase({ ...order, paid_at: null }, { paid: true })).toBeNull();
  });
  it("counts an order paid at pickup when placed", () => {
    expect(orderPurchase({ ...order, paid_at: null }, { paid: false, fbclid: "abc" })?.fbclid).toBe("abc");
  });
  it("ignores a reply without an order", () => {
    expect(orderPurchase(undefined, { paid: true })).toBeNull();
    expect(orderPurchase({ number: 5 }, { paid: true })).toBeNull();
  });
});

describe("purchaseBody", () => {
  const p = orderPurchase(order, { paid: true })!;
  it("uses the pixel's event ID, so Meta counts the order once", () => {
    const b = purchaseBody(p, {}, 1_766_200_000_000);
    expect(b.data[0].event_id).toBe("order-MA-1042");
    expect(b.data[0].event_time).toBe(1_766_200_000);
    expect(b.data[0].custom_data).toMatchObject({ currency: "INR", value: 931, order_id: "MA-1042", content_ids: ["BOTT-021", "BAG-01"] });
  });
  it("sends only the matching signals it has, nothing personal", () => {
    const b = purchaseBody(p, { ip: "1.2.3.4", ua: "UA", fbp: "fb.1.1.2" });
    expect(b.data[0].user_data).toEqual({ client_ip_address: "1.2.3.4", client_user_agent: "UA", fbp: "fb.1.1.2" });
    expect(Object.keys(b.data[0].user_data)).not.toEqual(expect.arrayContaining(["ph"]));
    expect(b.data[0].user_data).not.toHaveProperty("em");
  });
  it("adds the test code only when set", () => {
    expect(purchaseBody(p, {})).not.toHaveProperty("test_event_code");
    expect(purchaseBody(p, { testCode: "TEST123" }).test_event_code).toBe("TEST123");
  });
});

describe("fbcFor", () => {
  it("prefers Meta's own cookie", () => expect(fbcFor("fb.1.5.x", "y")).toBe("fb.1.5.x"));
  it("builds one from the ad click", () => expect(fbcFor(undefined, "IwAR1", 1000)).toBe("fb.1.1000.IwAR1"));
  it("has none without a click", () => expect(fbcFor(undefined, "")).toBeUndefined());
});
