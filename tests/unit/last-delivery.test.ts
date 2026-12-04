import { describe, expect, it } from "vitest";
import { parseLastDelivery } from "@/lib/delivery";

describe("last delivery address", () => {
  it("reads back a courier address with its PIN", () => {
    expect(parseLastDelivery(JSON.stringify({ del: "india", addr: "12 MG Road, Pune", pin: "411001" }))).toEqual({ del: "india", addr: "12 MG Road, Pune", pin: "411001" });
  });

  it("keeps a flat delivery without a PIN", () => {
    expect(parseLastDelivery(JSON.stringify({ del: "flat", addr: "Tower 4, 1203", pin: "" }))).toEqual({ del: "flat", addr: "Tower 4, 1203", pin: "" });
  });

  it("ignores pickup, broken or missing values", () => {
    expect(parseLastDelivery(null)).toBeNull();
    expect(parseLastDelivery("{oops")).toBeNull();
    expect(parseLastDelivery(JSON.stringify({ del: "pickup", addr: "", pin: "" }))).toBeNull();
  });

  it("drops a bad PIN but keeps the address", () => {
    expect(parseLastDelivery(JSON.stringify({ del: "hyd", addr: "Kondapur", pin: "12" }))).toEqual({ del: "hyd", addr: "Kondapur", pin: "" });
  });
});

describe("address from past orders on this phone", () => {
  it("takes the newest courier or flat order, skipping pickups", async () => {
    const store = new Map<string, string>();
    (globalThis as unknown as { localStorage: Storage }).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) } as Storage;
    const { lastOrderDeliveryRaw } = await import("@/lib/orders");
    expect(lastOrderDeliveryRaw()).toBeNull();
    const o = (number: string, placed_at: string, delivery: string, line: string, pin: string) => ({ number, token: "t", at: 0, images: [], order: { number, placed_at, delivery, address: line ? { line, pin } : null } });
    store.set(
      "minimo-orders",
      JSON.stringify([o("MA-3", "2026-12-03T10:00:00Z", "pickup", "", ""), o("MA-2", "2026-12-02T10:00:00Z", "india", "Raidurgam, Hyderabad", "500032"), o("MA-1", "2026-12-01T10:00:00Z", "hyd", "Kondapur", "500084")]),
    );
    expect(parseLastDelivery(lastOrderDeliveryRaw())).toEqual({ del: "india", addr: "Raidurgam, Hyderabad", pin: "500032" });
  });
});
