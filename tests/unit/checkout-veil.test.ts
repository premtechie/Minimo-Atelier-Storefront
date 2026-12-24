import { describe, expect, it } from "vitest";
import { checkoutStage } from "@/lib/checkout-veil";

const RZP = "https://api.razorpay.com";

describe("payment loading screen", () => {
  it("goes when Razorpay's form is up", () => {
    expect(checkoutStage(RZP, JSON.stringify({ event: "event", data: { event: "mx-analytics" } }))).toBe("ready");
    expect(checkoutStage(RZP, { event: "render", data: "" })).toBe("render");
  });
  it("goes when Razorpay reports a problem or closes", () => {
    for (const event of ["fault", "failure", "dismiss", "hidden"]) expect(checkoutStage(RZP, { event })).toBe("ready");
  });
  it("ignores other senders, other messages and junk", () => {
    expect(checkoutStage("https://example.com", { event: "render" })).toBeNull();
    expect(checkoutStage(RZP, { event: "event", data: { event: "shopify.order" } })).toBeNull();
    expect(checkoutStage(RZP, "not json")).toBeNull();
    expect(checkoutStage(RZP, null)).toBeNull();
  });
});
