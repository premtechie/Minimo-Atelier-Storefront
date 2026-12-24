"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { productHref } from "@/lib/format";
import { initialsOf, type FeaturedReview } from "@/lib/reviews";
import { Icon } from "./icon";
import { Stars } from "./stars";

/*
 * The cards beside the home carousel, as on Bluebee: two on desktop that
 * change with the carousel, and one row that changes by itself on phones and
 * tablets. They show only customer reviews checked against a sale (see
 * heroReviews), and nothing at all until there are some.
 */
const AUTO_MS = 4500;

function QuoteCard({ s, className = "" }: { s: FeaturedReview; className?: string }) {
  return (
    <figure className={`m-fact m-fact--review ${className}`}>
      <Link className="m-fact-hit" href={productHref(s.product.sku)} aria-label={`Review of ${s.product.name} by ${s.name}`} />
      <svg className="m-fact-q" width="22" height="20" viewBox="0 0 22 20" aria-hidden="true">
        <path d="M0 2a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v10c0 4.6-2.6 7.4-7 8v-3.4c2-.5 3-1.7 3-3.6H2a2 2 0 0 1-2-2zM13 2a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2v10c0 4.6-2.6 7.4-7 8v-3.4c2-.5 3-1.7 3-3.6h-3a2 2 0 0 1-2-2z" fill="currentColor" />
      </svg>
      <blockquote className="m-fact-text">{s.body}</blockquote>
      <figcaption className="m-fact-foot">
        <span className="m-fact-icon" aria-hidden="true">
          {initialsOf(s.name).slice(0, 1) || "★"}
          <span className="m-fact-tick">
            <Icon name="check" size={8} />
          </span>
        </span>
        <span className="m-fact-who">
          <span className="m-fact-name">{s.name}</span>
          <span className="m-fact-where">{s.location || "Verified buyer"}</span>
        </span>
        <Stars value={s.rating} size={12} />
      </figcaption>
    </figure>
  );
}

/** Desktop: one card each side of the bottle's name; a new pair with each carousel step. Needs two to look even. */
export function HeroQuotes({ reviews, step }: { reviews: FeaturedReview[]; step: number }) {
  const n = reviews.length;
  if (n < 2) return null;
  const at = (i: number) => reviews[i % n];
  // With only two cards there is nothing to change to: keep each on its own side.
  const k = n > 2 ? step * 2 : 0;
  return (
    <section className="m-facts" aria-label="Customer reviews">
      <QuoteCard key={`l${k}`} s={at(k)} className="m-fact--l" />
      <QuoteCard key={`r${k}`} s={at(k + 1)} className="m-fact--r" />
    </section>
  );
}

/** Phones and tablets: one card at a time, changing by itself until it is touched. */
export function QuoteCarousel({ reviews }: { reviews: FeaturedReview[] }) {
  const n = reviews.length;
  const track = useRef<HTMLDivElement>(null);
  const [cur, setCur] = useState(0);
  const [touched, setTouched] = useState(false);

  const show = (i: number) => {
    const el = track.current;
    const card = el?.children[i] as HTMLElement | undefined;
    if (!el || !card) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.offsetWidth) / 2, behavior: calm ? "auto" : "smooth" });
  };

  // Changes only while it is on screen, and never for shoppers who ask for less motion.
  useEffect(() => {
    const el = track.current;
    if (!el || touched || n < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let t = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        window.clearInterval(t);
        if (e.isIntersecting) t = window.setInterval(() => show((Number(el.dataset.at) + 1) % n), AUTO_MS);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [touched, n]);

  if (!n) return null;
  return (
    <section className="m-quotes" aria-roledescription="carousel" aria-label="Customer reviews">
      <div
        className="m-quotes-track"
        ref={track}
        data-at={cur}
        onPointerDown={() => setTouched(true)}
        onFocus={() => setTouched(true)}
        onScroll={(e) => {
          const el = e.currentTarget;
          const mid = el.scrollLeft + el.clientWidth / 2;
          const dist = Array.from(el.children, (c) => Math.abs((c as HTMLElement).offsetLeft + (c as HTMLElement).offsetWidth / 2 - mid));
          setCur(dist.indexOf(Math.min(...dist)));
        }}
      >
        {reviews.map((s, i) => (
          <QuoteCard key={s.id} s={s} className={i === cur ? "is-current" : ""} />
        ))}
      </div>
      {n > 1 && (
        <div className="m-quotes-dots">
          {reviews.map((s, i) => (
            <button
              key={s.id}
              type="button"
              className={i === cur ? "is-on" : ""}
              aria-label={`Show card ${i + 1} of ${n}`}
              aria-current={i === cur || undefined}
              onClick={() => {
                setTouched(true);
                show(i);
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
