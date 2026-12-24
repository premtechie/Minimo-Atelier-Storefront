import { readFileSync } from "node:fs";
import { expect, it } from "vitest";

const css = readFileSync("src/styles/scroll-fade.css", "utf8");
const tsx = readFileSync("src/components/scroll-fade.tsx", "utf8");

it("the edge fades cover the same rows and panels with and without scroll timelines", () => {
  const inCss = [...css.matchAll(/:is\(([^)]+)\)/g)].map((m) => m[1]);
  const inTsx = [...tsx.matchAll(/^const [XY] = "([^"]+)"/gm)].map((m) => m[1]);
  expect(inTsx).toHaveLength(2);
  expect(inCss).toEqual(inTsx);
});
