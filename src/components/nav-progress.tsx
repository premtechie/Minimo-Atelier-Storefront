"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoVeil } from "./logo-draw";

type State = "idle" | "busy" | "slow" | "done" | "fade";
/** Finish what is showing: the logo fades away, the bar runs to its end. */
const finish = (s: State): State => (s === "idle" || s === "fade" ? s : s === "slow" ? "fade" : "done");

/**
 * Shows that a page is on its way: a bar across the top as soon as a link is
 * tapped, then our logo writing itself on a blur of the page if it takes longer
 * than a moment, so a slow network never looks like a stuck site. Ends when the
 * new page shows.
 */
export function NavProgress() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<State>("idle");
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const start = () => {
      clear();
      setState((s) => (s === "slow" ? s : "busy"));
      timers.current.push(window.setTimeout(() => setState((s) => (s === "busy" ? "slow" : s)), 700));
      // Never leave it up forever if a page fails to arrive.
      timers.current.push(window.setTimeout(() => setState(finish), 20000));
    };
    // A tapped link to another page: full page loads and client navigations alike.
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      // Links that open a sheet instead (search, store tour) cancel the click and fetch nothing.
      window.setTimeout(() => {
        if (!e.defaultPrevented || pending.current > 0) start();
      }, 60);
    };
    // The app router loads a page that wasn't prefetched with an RSC request: count those.
    const pending = { current: 0 };
    const orig = window.fetch;
    window.fetch = function (input, init) {
      const h = new Headers(init?.headers ?? (input instanceof Request ? input.headers : undefined));
      const nav = h.get("rsc") === "1" && !h.has("next-router-prefetch") && !h.has("next-action");
      if (!nav) return orig.call(this, input, init);
      pending.current++;
      start();
      return orig.call(this, input, init).finally(() => {
        pending.current--;
        // The new page usually ends the bar first. A refresh keeps the same
        // address, so end it a little after the answer starts arriving.
        window.setTimeout(() => pending.current === 0 && setState(finish), 3000);
      });
    };
    // Coming back with the browser's Back button can bring the page back just as it was left, logo and all.
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      clear();
      setState("idle");
    };
    document.addEventListener("click", onClick);
    window.addEventListener("pageshow", onShow);
    return () => {
      window.removeEventListener("pageshow", onShow);
      document.removeEventListener("click", onClick);
      window.fetch = orig;
    };
  }, []);

  // A new page has arrived: finish the bar (adjusting state while rendering, not in an effect).
  const key = `${path}?${search}`;
  const [shown, setShown] = useState(key);
  if (shown !== key) {
    setShown(key);
    setState(finish);
  }

  useEffect(() => {
    if (state !== "done" && state !== "fade") return;
    clear();
    const t = window.setTimeout(() => setState("idle"), 300);
    return () => window.clearTimeout(t);
  }, [state]);

  return (
    <>
      <div className={`m-navbar is-${state}`} aria-hidden="true" />
      {(state === "slow" || state === "fade") && <LogoVeil label="Loading the page" off={state === "fade"} />}
    </>
  );
}
