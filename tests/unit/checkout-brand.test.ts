import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { checkoutBrand } from "@/lib/pay";

describe("Razorpay window branding", () => {
  it("shows our own logo while it loads, from a file that exists", () => {
    const url = checkoutBrand("https://www.minimoatelier.in").theme.custom_loader_branding_url;
    expect(url).toBe("https://www.minimoatelier.in/brand/checkout-loader.svg");
    expect(existsSync(`public${new URL(url).pathname}`)).toBe(true);
  });
  it("uses pictures that are already live on a preview", () => {
    const b = checkoutBrand("https://preview.minimoatelier.in");
    expect(b.image).toBe("https://www.minimoatelier.in/icon.png");
    expect(b.theme.custom_loader_branding_url).toContain("https://www.minimoatelier.in/_next/image");
  });
});
