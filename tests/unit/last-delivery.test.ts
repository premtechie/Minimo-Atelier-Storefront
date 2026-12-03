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
