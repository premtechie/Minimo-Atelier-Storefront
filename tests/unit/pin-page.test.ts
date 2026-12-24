import { describe, expect, it } from "vitest";
import { SHEET_CSS, SHEET_ID, holdForCheckout } from "@/lib/pin-page";

const fakes = (phone = true, y = 640) => {
  const head: { children: { id: string; textContent: string; remove: () => void }[]; appendChild: (el: { id: string; textContent: string; remove: () => void }) => void } = {
    children: [],
    appendChild: (el) => head.children.push(el),
  };
  const doc = {
    head,
    getElementById: (id: string) => head.children.find((c) => c.id === id) ?? null,
    createElement: () => {
      const el = { id: "", textContent: "", remove: () => (head.children = head.children.filter((c) => c !== el)) };
      return el;
    },
  } as unknown as Document;
  const scrolls: [number, number][] = [];
  const win = { scrollY: y, scrollTo: (x: number, yy: number) => scrolls.push([x, yy]), matchMedia: () => ({ matches: phone }) } as never;
  return { head, doc, win, scrolls };
};

describe("Razorpay sheet on the page while the keyboard is up", () => {
  it("on a phone, takes the page to the top and places the sheet on it", () => {
    const f = fakes();
    holdForCheckout(f.doc, f.win);
    expect(f.scrolls).toEqual([[0, 0]]);
    expect(f.head.children.map((c) => [c.id, c.textContent])).toEqual([[SHEET_ID, SHEET_CSS]]);
    expect(SHEET_CSS).toContain("position:absolute!important");
    expect(SHEET_CSS).not.toContain("position:fixed");
  });

  it("on close, takes the sheet off and returns the shopper to where they were, once", () => {
    const f = fakes();
    const release = holdForCheckout(f.doc, f.win);
    release();
    release();
    expect(f.head.children).toEqual([]);
    expect(f.scrolls).toEqual([
      [0, 0],
      [0, 640],
    ]);
  });

  it("leaves bigger screens alone", () => {
    const f = fakes(false);
    holdForCheckout(f.doc, f.win)();
    expect(f.head.children).toEqual([]);
    expect(f.scrolls).toEqual([]);
  });

  it("adds the sheet style only once if two sheets open", () => {
    const f = fakes();
    holdForCheckout(f.doc, f.win);
    holdForCheckout(f.doc, f.win);
    expect(f.head.children).toHaveLength(1);
  });
});
