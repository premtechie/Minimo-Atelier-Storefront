import { describe, expect, it } from "vitest";
import { current, status, steps, type Order } from "@/lib/orders";

const cod: Order = {
  number: "MA-0101",
  placed_at: "2026-12-21T10:00:00.000Z",
  status: "ordered",
  confirmed_at: null,
  paid_at: null,
  packed_at: null,
  shipped_at: null,
  cancelled_at: null,
  delivery: "india",
  address: { line: "Gachibowli", pin: "500032" },
  phone: "9000000001",
  courier: null,
  tracking_number: null,
  lines: [],
  gift_note: null,
  items_total: 249,
  shipping: 49,
  total: 298,
  refunded: 0,
  can_cancel: true,
  cod: true,
  cod_fee: 49,
};

describe("Cash on Delivery order", () => {
  it("asks for the cash on arrival instead of a payment now", () => {
    const pay = steps(cod).find((s) => s.key === "paid")!;
    expect(pay.title).toBe("Cash on Delivery");
    expect(pay.wait).toBe("Pay ₹298 when it arrives.");
  });

  it("waits on packing once confirmed, not on payment", () => {
    expect(current(cod)).toBe(0);
    expect(status(cod)[0]).toBe("Waiting for confirmation");
    const confirmed = { ...cod, confirmed_at: "2026-12-21T11:00:00.000Z" };
    expect(current(confirmed)).toBe(2);
    expect(status(confirmed)[0]).toBe("Cash on Delivery");
  });
});
