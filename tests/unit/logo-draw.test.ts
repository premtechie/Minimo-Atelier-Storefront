import { describe, expect, it } from "vitest";
import { logoDrawSvg } from "@/lib/logo-draw";

describe("the logo that writes itself", () => {
  const svg = logoDrawSvg();
  it("writes the six letters of minimo one after the other", () => {
    const word = [...svg.matchAll(/--at:(\d+)ms;--ms:(\d+)ms/g)].slice(0, 6).map((m) => [Number(m[1]), Number(m[2])]);
    expect(word).toHaveLength(6);
    for (let i = 1; i < word.length; i++) expect(word[i][0]).toBe(word[i - 1][0] + word[i - 1][1]);
  });
  it("is finished in under three seconds, with the dot, three petals and ATELIER", () => {
    const ends = [...svg.matchAll(/--at:(\d+)ms(?:;--ms:(\d+)ms)?/g)].map((m) => Number(m[1]) + Number(m[2] ?? 450));
    expect(Math.max(...ends)).toBeLessThan(3000);
    expect(svg.match(/ld-pop/g)).toHaveLength(4);
    expect(svg.match(/<path pathLength/g)).toHaveLength(13);
  });
});
