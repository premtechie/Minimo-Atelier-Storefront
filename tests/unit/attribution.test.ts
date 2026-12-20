import { describe, expect, it, vi } from "vitest";
import { clickFrom, fbclidFromCookie, freshClick } from "@/lib/attribution";
import { keepUtmOnly } from "@/components/web-analytics";

vi.mock("server-only", () => ({}));

describe("clickFrom", () => {
  const now = new Date("2026-12-19T10:00:00Z");
  it("keeps a Meta ad's utm tags and fbclid with the landing page", () => {
    const c = clickFrom("?utm_source=facebook&utm_medium=paid&utm_campaign=Xmas+gifts&fbclid=IwAR123&x=1", "/product/KC-1", now);
    expect(c).toEqual({ utm_source: "facebook", utm_medium: "paid", utm_campaign: "Xmas gifts", fbclid: "IwAR123", landing: "/product/KC-1", at: now.toISOString() });
  });
  it("ignores an untagged visit", () => {
    expect(clickFrom("?q=pencil", "/search", now)).toBeNull();
    expect(clickFrom("", "/", now)).toBeNull();
  });
  it("keeps a Google Ads click", () => {
    expect(clickFrom("?gclid=abc", "/", now)?.gclid).toBe("abc");
  });
});

describe("freshClick", () => {
  const at = "2026-12-01T00:00:00Z";
  it("counts a click for 30 days", () => {
    expect(freshClick(JSON.stringify({ fbclid: "a", at }), new Date("2026-12-20T00:00:00Z"))?.fbclid).toBe("a");
    expect(freshClick(JSON.stringify({ fbclid: "a", at }), new Date("2027-01-05T00:00:00Z"))).toBeNull();
  });
  it("shrugs off junk", () => {
    expect(freshClick("{nope")).toBeNull();
    expect(freshClick(null)).toBeNull();
  });
});

describe("fbclidFromCookie", () => {
  it("reads Meta's _fbc cookie", () => {
    expect(fbclidFromCookie("a=1; _fbc=fb.1.1734600000000.IwAR.x_y; b=2")).toBe("IwAR.x_y");
    expect(fbclidFromCookie("_fbp=fb.1.2.3")).toBe("");
  });
});

describe("adSource", () => {
  it("keeps only known text fields, trimmed", async () => {
    const { adSource } = await import("@/lib/orders-server");
    expect(adSource({ utm_source: " ig ", fbclid: "x", evil: "y", at: 5 })).toEqual({ utm_source: "ig", fbclid: "x" });
    expect(adSource("nope")).toBeUndefined();
    expect(adSource({})).toBeUndefined();
  });
});

describe("keepUtmOnly", () => {
  it("drops order tokens, click ids and search words before a page view is sent", () => {
    const e = keepUtmOnly({ type: "pageview", url: "https://minimoatelier.in/orders/W-1?t=secret&fbclid=x&utm_source=facebook&q=pen" });
    expect(e.url).toBe("https://minimoatelier.in/orders/W-1?utm_source=facebook");
  });
});
