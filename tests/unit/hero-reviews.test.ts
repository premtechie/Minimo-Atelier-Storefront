import { describe, expect, it } from "vitest";
import { heroReviews, type FeaturedReview } from "@/lib/reviews";

const r = (id: string, o: Partial<FeaturedReview> = {}): FeaturedReview => ({
  id,
  rating: 5,
  title: "",
  body: "Lovely bottle",
  name: "Test B.",
  verified: true,
  date: "2026-12-01T00:00:00.000Z",
  photos: [],
  reply: null,
  product: { sku: "BOTT-001", name: "Bottle" },
  ...o,
});

describe("heroReviews", () => {
  it("shows only reviews checked against a sale", () => {
    expect(heroReviews([r("a", { verified: false, source: "store" }), r("b")]).map((x) => x.id)).toEqual(["b"]);
  });
  it("leaves out low ratings and empty words, and stops at the limit", () => {
    expect(heroReviews([r("a", { rating: 3 }), r("b", { body: "  " }), r("c"), r("d"), r("e")], 2).map((x) => x.id)).toEqual(["c", "d"]);
  });
});
