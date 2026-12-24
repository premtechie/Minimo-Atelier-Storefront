import { describe, expect, it } from "vitest";
import { SHEET_CSS, SHEET_ID, holdForCheckout } from "@/lib/pin-page";

const fakes = (phone = true, y = 640) => {
  const head: { children: { id: string; textContent: string; remove: () => void }[]; appendChild: (el: { id: string; textContent: string; remove: () => void }) => void } = {
    children: [],
    appendChild: (el) => head.children.push(el),
  };
  const props = new Map<string, string>();
  const doc = {
    head,
    documentElement: { style: { setProperty: (k: string, v: string) => props.set(k, v), removeProperty: (k: string) => props.delete(k) } },
    getElementById: (id: string) => head.children.find((c) => c.id === id) ?? null,
    createElement: () => {
      const el = { id: "", textContent: "", remove: () => (head.children = head.children.filter((c) => c !== el)) };
      return el;
    },
  } as unknown as Document;
  const scrolls: [number, number][] = [];
  const on: Record<string, (() => void)[]> = {};
  const add = (k: string, f: () => void) => (on[k] ??= []).push(f);
  const del = (k: string, f: () => void) => (on[k] = (on[k] ?? []).filter((g) => g !== f));
  const vv = { height: 800, addEventListener: (k: string, f: () => void) => add("vv:" + k, f), removeEventListener: (k: string, f: () => void) => del("vv:" + k, f) };
  const w = {
    scrollY: y,
    innerHeight: 800,
    scrollTo: (x: number, yy: number) => {
      scrolls.push([x, yy]);
      w.scrollY = yy;
    },
    matchMedia: () => ({ matches: phone }),
    visualViewport: vv,
    addEventListener: add,
    removeEventListener: del,
  };
  const fire = (k: string) => (on[k] ?? []).forEach((f) => f());
  return { head, doc, win: w as never, w, vv, fire, on, scrolls, props };
};

describe("Razorpay sheet on the page while the keyboard is up", () => {
  it("on a phone, takes the page to the top and places the sheet on it", () => {
    const f = fakes();
    holdForCheckout(f.doc, f.win);
    expect(f.scrolls).toEqual([[0, 0]]);
    expect(f.head.children.map((c) => [c.id, c.textContent])).toEqual([[SHEET_ID, SHEET_CSS]]);
    expect(SHEET_CSS).toContain("position:absolute!important");
    expect(SHEET_CSS).not.toContain("position:fixed");
    expect(SHEET_CSS).toContain("env(safe-area-inset-top");
    expect(f.props.get("--rzp-sheet-h")).toBe("800px");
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

  it("brings the whole sheet back into view when the keyboard goes away, and leaves the page alone while it is up", () => {
    const f = fakes();
    const release = holdForCheckout(f.doc, f.win);
    f.vv.height = 450; // keyboard up: the browser scrolls the number box into view
    f.w.scrollY = 420;
    f.fire("scroll");
    f.fire("vv:resize");
    expect(f.scrolls).toEqual([[0, 0]]);
    expect(f.props.get("--rzp-sheet-h")).toBe("800px"); // height kept while the keyboard is up
    f.vv.height = 740; // keyboard down, browser bar showing
    f.fire("vv:resize");
    expect(f.props.get("--rzp-sheet-h")).toBe("740px");
    expect(f.scrolls).toEqual([
      [0, 0],
      [0, 0],
    ]);
    f.w.scrollY = 120; // a swipe while the keyboard is down
    f.fire("scroll");
    expect(f.w.scrollY).toBe(0);
    release();
    expect(Object.values(f.on).flat()).toEqual([]);
    expect(f.props.has("--rzp-sheet-h")).toBe(false);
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
