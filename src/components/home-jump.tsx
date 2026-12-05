"use client";

import { useEffect, useState } from "react";

/**
 * The section tabs under the home carousel: they jump down this page only, and
 * stick to the top once scrolled past, showing the section you're in.
 */
export function HomeJump({ tabs }: { tabs: { id: string; label: string }[] }) {
  const [on, setOn] = useState(tabs[0]?.id);
  useEffect(() => {
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) if (e.isIntersecting) setOn(e.target.id);
      },
      { rootMargin: "-35% 0px -60% 0px" },
    );
    for (const t of tabs) {
      const el = document.getElementById(t.id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [tabs]);
  return (
    <nav className="m-jump" aria-label="On this page">
      <div className="m-jump-row">
        {tabs.map((t) => (
          <a
            key={t.id}
            href={`#${t.id}`}
            className={`m-chip ${on === t.id ? "is-on" : ""}`}
            aria-current={on === t.id ? "true" : undefined}
            onClick={(e) => {
              const el = document.getElementById(t.id);
              if (!el) return;
              e.preventDefault();
              el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
              setOn(t.id);
            }}
          >
            {t.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
