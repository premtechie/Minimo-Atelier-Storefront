"use client";

import Link from "next/link";
import { useState } from "react";
import { initialsOf, reviewPhotoUrl, shortReviewDate, type FeaturedReview, type PublicReview } from "@/lib/reviews";
import { Stars } from "./stars";

/*
 * One review in the quote-card style (reference: Minimo's screenshot, Dec 2026):
 * a quote mark, the buyer's words, their photo, a round initials avatar, name,
 * where they're from, stars · Verified (when checked against a sale) · date, and the shop's reply under a
 * dashed line. Used on product pages and on the home page's strip.
 */
export function ReviewCard({ r, onPhoto, product }: { r: PublicReview; onPhoto: (at: number) => void; product?: FeaturedReview["product"] }) {
  const [open, setOpen] = useState(false);
  const long = r.body.length > 280;
  return (
    <article className="rq-card">
      <svg className="rq-q" width="30" height="26" viewBox="0 0 30 26" aria-hidden="true">
        <path d="M2 2h9v10.5c0 6-2.6 9.8-8 11.5M18 2h9v10.5c0 6-2.6 9.8-8 11.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <div className="rq-main">
        {r.title && <h3 className="rq-title">{r.title}</h3>}
        <p className="rq-text">{long && !open ? `${r.body.slice(0, 260).trimEnd()}…` : r.body}</p>
        {long && (
          <button type="button" className="rv-link" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Show less" : "Read more"}
          </button>
        )}
        {r.photos.length > 0 && (
          <div className="rq-photos">
            {r.photos.slice(0, 3).map((p, i) => (
              <button key={p.id} type="button" className="rv-thumb rq-photo" aria-label={`Open photo ${i + 1} from ${r.name}`} onClick={() => onPhoto(i)}>
                {/* eslint-disable-next-line @next/next/no-img-element -- served from /img/review, cached a day */}
                <img src={reviewPhotoUrl(p.id)} alt="" loading="lazy" decoding="async" width={p.width} height={p.height} />
              </button>
            ))}
            {r.photos.length > 3 && <span className="rq-more">+{r.photos.length - 3}</span>}
          </div>
        )}
        <div className="rq-who">
          <span className="rq-av" aria-hidden="true">
            {initialsOf(r.name) || "★"}
          </span>
          <div className="rq-who-text">
            <b>{r.name}</b>
            {r.location && <span className="rq-loc">{r.location}</span>}
            <span className="rq-meta">
              <Stars value={r.rating} size={13} />
              <span aria-hidden="true">·</span>
              {r.verified && (
                <>
                  <span className="rq-badge">Verified</span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <time dateTime={r.date}>{shortReviewDate(r.date)}</time>
            </span>
          </div>
        </div>
        {product && (
          <Link className="rq-product" href={`/product/${product.sku}`}>
            {product.name} →
          </Link>
        )}
        {r.reply && (
          <p className="rq-reply">
            <b>Reply from Minimo Atelier</b>
            {r.reply}
          </p>
        )}
      </div>
    </article>
  );
}
