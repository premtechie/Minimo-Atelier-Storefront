import { describe, expect, it } from "vitest";
import { FIT_CSS, fitSheet, holdForCheckout, pinPage } from "@/lib/pin-page";

type Listener = () => void;

const fakes = (y = 640, withViewport = true) => {
  const props = new Map<string, string>();
  const body = { style: { position: "", top: "", left: "", right: "", width: "", overflow: "auto" } };
  const html = {
    style: {
      overflow: "",
      setProperty: (k: string, v: string) => props.set(k, v),
      removeProperty: (k: string) => props.delete(k),
    },
  };
  const head: { children: { id: string; textContent: string; remove: () => void }[]; appendChild: (el: { id: string; textContent: string; remove: () => void }) => void } = {
    children: [],
    appendChild: (el) => head.children.push(el),
  };
  const doc = {
    body,
    documentElement: html,
    head,
    getElementById: (id: string) => head.children.find((c) => c.id === id) ?? null,
    createElement: () => {
      const el = { id: "", textContent: "", remove: () => (head.children = head.children.filter((c) => c !== el)) };
      return el;
    },
  } as unknown as Document;
  const listeners: Record<string, Listener[]> = {};
  const vv = {
    height: 800,
    offsetTop: 0,
    addEventListener: (t: string, f: Listener) => (listeners[t] ??= []).push(f),
    removeEventListener: (t: string, f: Listener) => (listeners[t] = (listeners[t] ?? []).filter((g) => g !== f)),
  };
  const fire = (t: string) => (listeners[t] ?? []).forEach((f) => f());
  const scrolls: [number, number][] = [];
  const win = { scrollY: y, innerHeight: 800, scrollTo: (x: number, yy: number) => scrolls.push([x, yy]), visualViewport: withViewport ? vv : null } as never;
  return { body, html, head, props, scrolls, doc, win, vv, fire, listeners };
};

describe("holding the page still behind Razorpay's sheet", () => {
  it("pins the page at its scroll position on every device, then puts everything back", () => {
    const f = fakes(640);
    const unpin = pinPage(f.doc, f.win);
    expect(f.body.style).toMatchObject({ position: "fixed", top: "-640px", width: "100%", overflow: "hidden" });
    expect(f.html.style.overflow).toBe("hidden");
    unpin();
    unpin();
    expect(f.body.style).toMatchObject({ position: "", top: "", width: "", overflow: "auto" });
    expect(f.html.style.overflow).toBe("");
    expect(f.scrolls).toEqual([[0, 640]]);
  });
});

describe("keeping the sheet above the phone keyboard", () => {
  it("sizes Razorpay's container to the area above the keyboard as it opens and closes", () => {
    const f = fakes();
    const stop = fitSheet(f.doc, f.win);
    expect(f.head.children).toHaveLength(1);
    expect(f.head.children[0].textContent).toBe(FIT_CSS);
    expect(f.props.get("--rzp-vv-h")).toBe("800px");

    // Keyboard opens and the browser pans the visible area down a little.
    f.vv.height = 452.4;
    f.vv.offsetTop = 30;
    f.fire("resize");
    f.fire("scroll");
    expect(f.props.get("--rzp-vv-h")).toBe("452px");
    expect(f.props.get("--rzp-vv-top")).toBe("30px");

    stop();
    stop();
    expect(f.head.children).toHaveLength(0);
    expect(f.props.size).toBe(0);
    expect(f.listeners.resize).toEqual([]);
    expect(f.listeners.scroll).toEqual([]);
  });

  it("overrides Razorpay's full-screen phone layout", () => {
    expect(FIT_CSS).toContain(".razorpay-container{top:var(--rzp-vv-top,0px)!important");
    expect(FIT_CSS).toContain("height:var(--rzp-vv-h,100%)!important");
    expect(FIT_CSS).toMatch(/razorpay-mobile-layout\{position:absolute!important;top:0!important;height:100%!important/);
  });

  it("does nothing on an old browser without a visual viewport", () => {
    const f = fakes(0, false);
    fitSheet(f.doc, f.win)();
    expect(f.head.children).toHaveLength(0);
  });

  it("holds and releases both together", () => {
    const f = fakes(120);
    const release = holdForCheckout(f.doc, f.win, "fit");
    expect(f.body.style.position).toBe("fixed");
    expect(f.head.children).toHaveLength(1);
    release();
    expect(f.body.style.position).toBe("");
    expect(f.head.children).toHaveLength(0);
    expect(f.scrolls).toEqual([[0, 120]]);
  });
});

describe("comparing the fixes on the preview site", () => {
  const store = () => {
    const m = new Map<string, string>();
    return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
  };

  it("lets ?kb= pick the fix on preview and keeps it for the tab", async () => {
    const { holdMode } = await import("@/lib/pin-page");
    const s = store();
    expect(holdMode({ hostname: "preview.minimoatelier.in", search: "?kb=off" }, s)).toBe("off");
    expect(holdMode({ hostname: "preview.minimoatelier.in", search: "" }, s)).toBe("off");
    expect(holdMode({ hostname: "preview.minimoatelier.in", search: "?kb=pin" }, s)).toBe("pin");
    expect(holdMode({ hostname: "preview.minimoatelier.in", search: "?kb=bogus" }, store())).toBe("fit");
  });

  it("always uses the full fix on the live site", async () => {
    const { holdMode } = await import("@/lib/pin-page");
    expect(holdMode({ hostname: "www.minimoatelier.in", search: "?kb=off" }, store())).toBe("fit");
  });

  it("does nothing in off mode and only pins in pin mode", () => {
    const f = fakes(50);
    holdForCheckout(f.doc, f.win, "off");
    expect(f.body.style.position).toBe("");
    const release = holdForCheckout(f.doc, f.win, "pin");
    expect(f.body.style.position).toBe("fixed");
    expect(f.head.children).toHaveLength(0);
    release();
  });
});
