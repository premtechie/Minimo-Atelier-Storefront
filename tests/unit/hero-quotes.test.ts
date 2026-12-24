import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { HeroQuotes, QuoteCarousel } from "@/components/hero-quotes";
import type { FeaturedReview } from "@/lib/reviews";

const r = (id: string) =>
  ({ id, rating: 5, title: "", body: "Lovely bottle", name: "Test B.", verified: true, date: "2026-12-01T00:00:00.000Z", photos: [], reply: null, product: { sku: "BOTT-001", name: "Bottle" } }) as FeaturedReview;
const row = (reviews: FeaturedReview[]) => renderToStaticMarkup(createElement(QuoteCarousel, { reviews }));
const pair = (reviews: FeaturedReview[]) => renderToStaticMarkup(createElement(HeroQuotes, { reviews, step: 0 }));

describe("home review cards", () => {
  it("shows nothing until there is a review", () => {
    expect(row([])).toBe("");
    expect(pair([])).toBe("");
  });
  it("shows one review alone on phones, without dots, and a pair on desktop from two", () => {
    expect(row([r("a")]).match(/<figure/g)).toHaveLength(1);
    expect(row([r("a")])).not.toContain("m-quotes-dots");
    expect(pair([r("a")])).toBe("");
    expect(pair([r("a"), r("b")]).match(/<figure/g)).toHaveLength(2);
  });
});
