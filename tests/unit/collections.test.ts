import { describe, expect, it } from "vitest";
import { COLLECTIONS, GROUPS, groupOf } from "@/lib/collections";

const p = (category_slug: string, name = "Thing", price = 99) => ({ category_slug, name, price });

describe("header collections", () => {
  it("files categories into the Shop menu groups", () => {
    expect(groupOf(p("diaries-and-planners"))).toBe("stationery");
    expect(groupOf(p("erasers"))).toBe("stationery");
    expect(groupOf(p("fidget-toys"))).toBe("toys");
    expect(groupOf(p("toy-cars"))).toBe("toys");
    expect(groupOf(p("hair-claw"))).toBe("hair-jewellery");
    expect(groupOf(p("earrings"))).toBe("hair-jewellery");
    expect(groupOf(p("key-chains"))).toBe("hair-jewellery");
    expect(groupOf(p("jelly-bags"))).toBe("bags-home");
    expect(groupOf(p("lunch-and-kitchen", "Lunch box"))).toBe("bags-home");
  });
  it("leaves bottles to the Bottles menu", () => {
    expect(groupOf(p("bottle", "Kids sipper", 349))).toBeNull();
  });
  it("has a page for every menu link", () => {
    for (const k of ["bottles", "trending", "best-sellers", "new", "under-99", ...Object.keys(GROUPS)]) expect(COLLECTIONS[k]).toBeTruthy();
  });
});
