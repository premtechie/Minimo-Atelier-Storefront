"use client";

import { useState } from "react";
import { BOTTLE_TYPES, bottleType, type BottleType } from "@/lib/bottles";
import type { Product } from "@/lib/types";
import { ProductCard } from "./cards";

/** The home page's bottle section: type chips over a grid of cards. */
export function BottleShelf({ items }: { items: Product[] }) {
  const [type, setType] = useState<BottleType>("all");
  const types = BOTTLE_TYPES.filter((t) => t.id === "all" || items.some((p) => bottleType(p) === t.id));
  const list = (type === "all" ? items : items.filter((p) => bottleType(p) === type)).slice(0, 8);
  return (
    <>
      <div className="m-chiprow m-bottle-chips" role="group" aria-label="Bottle type">
        {types.map((t) => (
          <button key={t.id} type="button" className="m-chip" aria-pressed={type === t.id} onClick={() => setType(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="m-grid">
        {list.map((p) => (
          <ProductCard key={p.sku} p={p} />
        ))}
      </div>
    </>
  );
}
