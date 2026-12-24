"use client";

import { useEffect } from "react";

/* The same lists as styles/scroll-fade.css. */
const X = ".m-chiprow, .m-pills, .m-col-chips, .m-jump-row, .m-hrow, .a-menu, .a-saved, .st-boxes, .st-tabs, .st-tray, .st-sv-chips, .st-share-thumbs, .st-who-chips, .e-pillrow, .d-offers-rail, .d-tabs-row, .rq-grid, .cd-pairs";
const Y = ".d-thumbs-scroll, .s-body, .e-sh-body, .rv-scroll, .cd-body, .cd-choices, .e-fullmenu nav";
const SIZE = 36;

/** Sets how deep each edge of a scrolling box fades: as far as there is more past it, up to SIZE. */
function fade(el: HTMLElement, axis: "x" | "y") {
  const [at, view, all] = axis === "x" ? [el.scrollLeft, el.clientWidth, el.scrollWidth] : [el.scrollTop, el.clientHeight, el.scrollHeight];
  const scrolls = all - view > 1 && /auto|scroll/.test(getComputedStyle(el)[axis === "x" ? "overflowX" : "overflowY"]);
  if (!scrolls) return el.removeAttribute("data-ef");
  el.dataset.ef = axis;
  el.style.setProperty("--ef-a", `${Math.min(SIZE, Math.max(0, at))}px`);
  el.style.setProperty("--ef-b", `${Math.min(SIZE, Math.max(0, all - view - at))}px`);
}

/** The edge fades for browsers without scroll timelines (older iPhones, Firefox); everywhere else CSS does it and this stays idle. */
export function ScrollFade() {
  useEffect(() => {
    if (CSS.supports("animation-timeline: scroll()")) return;
    let t = 0;
    const scan = () => {
      t = 0;
      document.querySelectorAll<HTMLElement>(X).forEach((el) => fade(el, "x"));
      document.querySelectorAll<HTMLElement>(Y).forEach((el) => fade(el, "y"));
    };
    const soon = () => {
      t ||= window.setTimeout(scan, 200);
    };
    const onScroll = (e: Event) => {
      const el = e.target;
      if (!(el instanceof HTMLElement)) return;
      if (el.matches(X)) fade(el, "x");
      else if (el.matches(Y)) fade(el, "y");
    };
    soon();
    const seen = new MutationObserver(soon);
    seen.observe(document.body, { childList: true, subtree: true });
    document.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", soon);
    return () => {
      window.clearTimeout(t);
      seen.disconnect();
      document.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", soon);
    };
  }, []);
  return null;
}
