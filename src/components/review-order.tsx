"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Icon } from "./icon";
import { ReviewSheet } from "./reviews";

type Page = { order: string; first_name: string; items: { sku: string; name: string; review: "pending" | "published" | "hidden" | null }[] };

/** The order's pieces from a review link, each with Write a review (or where their review stands). */
export function ReviewOrder({ link }: { link: string }) {
  const [page, setPage] = useState<Page | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<{ sku: string; name: string } | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/reviews/request", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ link }) });
      const data = await res.json().catch(() => ({}));
      if (res.ok) setPage(data as Page);
      else setError((data as { error?: { message?: string } }).error?.message ?? "This review link isn't valid any more.");
    } catch {
      setError("We couldn't reach the shop just now. Please try again in a minute.");
    }
  }, [link]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reading the order behind the link
    void load();
  }, [load]);

  if (error)
    return (
      <div className="rq-order-box">
        <h1 className="rq-order-title">Review your order</h1>
        <p>{error}</p>
        <Link className="rv-primary" href="/orders">
          My orders
        </Link>
      </div>
    );
  if (!page)
    return (
      <div className="rq-order-box" aria-busy="true">
        <h1 className="rq-order-title">Review your order</h1>
        <p>One moment…</p>
      </div>
    );
  return (
    <div className="rq-order-box">
      <p className="d-eyebrow">Order {page.order}</p>
      <h1 className="rq-order-title">{page.first_name ? `How was it, ${page.first_name}?` : "How was your order?"}</h1>
      <p>Tap a piece to rate it and say a few words. A photo of it in use helps other shoppers most. Reviews appear once we&apos;ve checked them, usually within a day.</p>
      <ul className="rq-order-list">
        {page.items.map((it) => (
          <li key={it.sku}>
            {/* eslint-disable-next-line @next/next/no-img-element -- the product's own photo */}
            <img src={`/img/${it.sku}`} alt="" width={64} height={64} loading="lazy" onError={(e) => (e.currentTarget.style.visibility = "hidden")} />
            <span className="rq-order-name">{it.name}</span>
            {it.review === "published" ? (
              <span className="rq-order-done">
                <Icon name="check" size={14} /> Live
              </span>
            ) : it.review === "pending" ? (
              <button type="button" className="rq-order-edit" onClick={() => setOpen(it)}>
                Sent · Edit
              </button>
            ) : (
              <button type="button" className="d-reviews-write" onClick={() => setOpen(it)}>
                <Icon name="pen" size={16} /> {it.review ? "Edit review" : "Write a review"}
              </button>
            )}
          </li>
        ))}
      </ul>
      {open && (
        <ReviewSheet
          sku={open.sku}
          name={open.name}
          link={link}
          onClose={() => {
            setOpen(null);
            void load();
          }}
        />
      )}
    </div>
  );
}
