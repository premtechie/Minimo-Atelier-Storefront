import { describe, expect, it } from "vitest";
import { gridPhotos } from "@/components/variant-hero";
import { materialPic } from "@/lib/bottles";

const colour = (name: string, ...photoUrls: string[]) => ({ name, swatch: null, available: true, photoUrls });
const main = [{ src: "/main", alt: "Bottle", sample: false }];
const srcs = (list: { src: string }[]) => list.map((i) => i.src);

describe("the bottle photo grid", () => {
  const pink = colour("Pink", "/p1", "/p2");
  const blue = colour("Blue", "/b1", "/b2");

  it("shows the picked colour's photos, then one of each other colour, without the repeats", () => {
    expect(srcs(gridPhotos("Bottle", blue, [pink, blue], ["/group"], main))).toEqual(["/b1", "/b2", "/p1"]);
    expect(gridPhotos("Bottle", blue, [pink, blue], [], main).map((i) => i.alt)).toEqual(["Bottle, Blue", "Bottle, Blue, photo 2", "Bottle, Pink"]);
  });

  it("opens a colour without photos on the product's own, never on another colour's", () => {
    const red = colour("Red");
    expect(srcs(gridPhotos("Bottle", red, [pink, red], ["/group"], main))).toEqual(["/main", "/group", "/p1"]);
    expect(srcs(gridPhotos("Bottle", pink, [pink, red], ["/group"], main))).toEqual(["/p1", "/p2", "/main", "/group"]);
  });
});

describe("materialPic", () => {
  const pics = { steel: "/s", silicone: "/r", plastic: "/l" };
  it("finds the part a material makes, and nothing for a bottle without pictures", () => {
    expect(materialPic("304 stainless steel", pics)).toBe("/s");
    expect(materialPic("PP and PS plastic", pics)).toBe("/l");
    expect(materialPic("Glass", pics)).toBeUndefined();
    expect(materialPic("304 stainless steel")).toBeUndefined();
  });
});
