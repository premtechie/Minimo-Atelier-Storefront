"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Shows that a page is on its way: a bar across the top as soon as a link is
 * tapped, and a "Loading…" pill if the page takes longer than a moment, so a
 * slow network never looks like a stuck site. Ends when the new page shows.
 */
export function NavProgress() {
  const path = usePathname();
  const search = useSearchParams().toString();
  const [state, setState] = useState<"idle" | "busy" | "slow" | "done">("idle");
  const timers = useRef<number[]>([]);

  const clear = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      clear();
      setState("busy");
      timers.current.push(window.setTimeout(() => setState("slow"), 700));
      // Never leave the bar up forever if a page fails to arrive.
      timers.current.push(window.setTimeout(() => setState("idle"), 20000));
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  // A new page has arrived: finish the bar (adjusting state while rendering, not in an effect).
  const key = `${path}?${search}`;
  const [shown, setShown] = useState(key);
  if (shown !== key) {
    setShown(key);
    if (state !== "idle") setState("done");
  }

  useEffect(() => {
    if (state !== "done") return;
    clear();
    const t = window.setTimeout(() => setState("idle"), 300);
    return () => window.clearTimeout(t);
  }, [state]);

  return (
    <>
      <div className={`m-navbar is-${state}`} aria-hidden="true" />
      {state === "slow" && (
        <div className="m-navpill" role="status" aria-live="polite">
          <span className="m-navpill-spin" aria-hidden="true" />
          Loading…
        </div>
      )}
    </>
  );
}
