import { describe, expect, it } from "vitest";
import { isIOS, pinPage } from "@/lib/pin-page";

const fakes = (y = 640) => {
  const body = { style: { position: "", top: "", left: "", right: "", width: "", overflow: "auto" } };
  const html = { style: { overflow: "" } };
  const scrolls: [number, number][] = [];
  const doc = { body, documentElement: html } as unknown as Document;
  const win = { scrollY: y, scrollTo: (x: number, yy: number) => scrolls.push([x, yy]) } as unknown as Window;
  return { body, html, scrolls, doc, win };
};

describe("pinning the page behind Razorpay's sheet", () => {
  it("knows an iPhone, an iPad posing as a Mac, and not Android or a desktop Mac", () => {
    expect(isIOS({ userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) CriOS/131", maxTouchPoints: 5 })).toBe(true);
    expect(isIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605", maxTouchPoints: 5 })).toBe(true);
    expect(isIOS({ userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605", maxTouchPoints: 0 })).toBe(false);
    expect(isIOS({ userAgent: "Mozilla/5.0 (Linux; Android 14; SM-A155F) Chrome/131 Mobile", maxTouchPoints: 5 })).toBe(false);
  });

  it("on iPhone holds the page at its scroll position, then puts everything back", () => {
    const f = fakes(640);
    const unpin = pinPage(f.doc, f.win, true);
    expect(f.body.style).toMatchObject({ position: "fixed", top: "-640px", width: "100%", overflow: "hidden" });
    expect(f.html.style.overflow).toBe("hidden");
    unpin();
    unpin();
    expect(f.body.style).toMatchObject({ position: "", top: "", width: "", overflow: "auto" });
    expect(f.html.style.overflow).toBe("");
    expect(f.scrolls).toEqual([[0, 640]]);
  });

  it("leaves other devices alone", () => {
    const f = fakes();
    pinPage(f.doc, f.win, false)();
    expect(f.body.style.position).toBe("");
    expect(f.scrolls).toEqual([]);
  });
});
