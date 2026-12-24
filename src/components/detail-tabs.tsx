"use client";

import { useRef, useState, type ReactNode } from "react";

export type DetailTab = { id: string; label: string; body: ReactNode };

/** Pills over one card. Every panel is in the page from the start, so search engines read them all. */
export function DetailTabs({ tabs }: { tabs: DetailTab[] }) {
  const [at, setAt] = useState(0);
  const row = useRef<HTMLDivElement>(null);
  const go = (i: number) => {
    const to = (i + tabs.length) % tabs.length;
    setAt(to);
    row.current?.querySelectorAll<HTMLButtonElement>("[role=tab]")[to]?.focus();
  };
  return (
    <div className="d-tabs">
      <div
        className="d-tabs-row"
        role="tablist"
        aria-label="Product details"
        ref={row}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(at + 1);
          else if (e.key === "ArrowLeft") go(at - 1);
          else return;
          e.preventDefault();
        }}
      >
        {tabs.map((t, i) => (
          <button key={t.id} type="button" role="tab" id={`tab-${t.id}`} aria-controls={`panel-${t.id}`} aria-selected={i === at} tabIndex={i === at ? 0 : -1} className="d-tab" onClick={() => setAt(i)}>
            {t.label}
          </button>
        ))}
      </div>
      {tabs.map((t, i) => (
        <div key={t.id} role="tabpanel" id={`panel-${t.id}`} aria-labelledby={`tab-${t.id}`} className="d-tab-panel" hidden={i !== at}>
          {t.body}
        </div>
      ))}
    </div>
  );
}
