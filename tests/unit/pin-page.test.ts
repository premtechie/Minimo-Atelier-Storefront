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
  const scrolls: number[] = [];
  const on: Record<string, (() => void)[]> = {};
  const add = (k: string, f: () => void) => (on[k] ??= []).push(f);
  const del = (k: string, f: () => void) => (on[k] = (on[k] ?? []).filter((g) => g !== f));
  const vv = { height: 800, addEventListener: (k: string, f: () => void) => add("vv:" + k, f), removeEventListener: (k: string, f: () => void) => del("vv:" + k, f) };
  const w = {
    scrollY: y,
    innerHeight: 800,
    scrollTo: (o: { top: number }) => {
      scrolls.push(o.top);
      w.scrollY = o.top;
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
  it("on a phone, places a full-height sheet where the shopper is, without moving the page", () => {
    const f = fakes();
    holdForCheckout(f.doc, f.win);
    expect(f.scrolls).toEqual([]);
    expect(f.props.get("--rzp-sheet-top")).toBe("640px");
    expect(f.head.children.map((c) => [c.id, c.textContent])).toEqual([[SHEET_ID, SHEET_CSS]]);
    expect(SHEET_CSS).toContain("position:absolute!important");
    expect(SHEET_CSS).toContain("height:100vh!important");
    expect(SHEET_CSS).not.toContain("position:fixed");
  });

  it("lets the browser scroll the box up while the keyboard is up, and returns to the sheet once it is down", () => {
    const f = fakes();
    const release = holdForCheckout(f.doc, f.win);
    f.vv.height = 450; // keyboard up: the browser scrolls the number box into view
    f.w.scrollY = 1060;
    f.fire("scroll");
    f.fire("vv:resize");
    expect(f.scrolls).toEqual([]);
    f.vv.height = 740; // keyboard down, browser bar showing
    f.fire("vv:resize");
    expect(f.scrolls).toEqual([640]);
    f.w.scrollY = 700; // a swipe while the keyboard is down
    f.fire("scroll");
    expect(f.w.scrollY).toBe(640);
    release();
    expect(Object.values(f.on).flat()).toEqual([]);
    expect(f.props.has("--rzp-sheet-top")).toBe(false);
    expect(f.head.children).toEqual([]);
  });

  it("on close, leaves the shopper where they were, once", () => {
    const f = fakes();
    const release = holdForCheckout(f.doc, f.win);
    f.w.scrollY = 900;
    release();
    release();
    expect(f.scrolls).toEqual([640]);
  });

  it("leaves bigger screens alone", () => {
    const f = fakes(false);
    holdForCheckout(f.doc, f.win)();
    expect(f.head.children).toEqual([]);
    expect(f.props.size).toBe(0);
  });

  it("adds the sheet style only once if two sheets open", () => {
    const f = fakes();
    holdForCheckout(f.doc, f.win);
    holdForCheckout(f.doc, f.win);
    expect(f.head.children).toHaveLength(1);
  });
});
