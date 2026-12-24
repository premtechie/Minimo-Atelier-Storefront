"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { productHref } from "@/lib/format";
import { initialsOf, type FeaturedReview } from "@/lib/reviews";
import { Icon, type IconName } from "./icon";
import { Stars } from "./stars";

/*
 * The cards beside the home carousel, as on Bluebee: two on desktop that
 * change with the carousel, and one row that changes by itself on phones and
 * tablets. They show checked customer reviews (see heroReviews); any gap is
 * filled with a store fact, never a made-up quote.
 */
type Fact = { icon: IconName; text: string; name: string; where: string; href: string; label: string };
const FACTS: Fact[] = [
  { icon: "store", text: "See every bottle in person before you order.", name: "Visit our store", where: "Honer Vivantis", href: "/visit-our-store", label: "Visit our store in Honer Vivantis" },
  { icon: "clock", text: "Order today, it ships within 24 hours. Wrapped by hand.", name: "Ships in 24 h", where: "Tracked across India", href: "/help/shipping", label: "Delivery times" },
];

const AUTO_MS = 4500;

/** Always two or more cards, reviews first. */
function slidesOf(reviews: FeaturedReview[]): (FeaturedReview | Fact)[] {
  return reviews.length > 1 ? reviews : [...reviews, ...FACTS.slice(reviews.length)];
}

function QuoteCard({ s, className = "" }: { s: FeaturedReview | Fact; className?: string }) {
  if ("rating" in s) {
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
  return (
    <figure className={`m-fact ${className}`}>
      <Link className="m-fact-hit" href={s.href} aria-label={s.label} />
      <blockquote className="m-fact-text">{s.text}</blockquote>
      <figcaption className="m-fact-foot">
        <span className="m-fact-icon">
          <Icon name={s.icon} size={13} />
        </span>
        <span className="m-fact-who">
          <span className="m-fact-name">{s.name}</span>
          <span className="m-fact-where">{s.where}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Desktop: one card each side of the bottle's name; a new pair with each carousel step. */
export function HeroQuotes({ reviews, step }: { reviews: FeaturedReview[]; step: number }) {
  const slides = slidesOf(reviews);
  const at = (i: number) => slides[i % slides.length];
  // With only two cards there is nothing to change to: keep each on its own side.
  const k = slides.length > 2 ? step * 2 : 0;
  return (
    <section className="m-facts" aria-label={reviews.length ? "Customer reviews" : "Store facts"}>
      <QuoteCard key={`l${k}`} s={at(k)} className="m-fact--l" />
      <QuoteCard key={`r${k}`} s={at(k + 1)} className="m-fact--r" />
    </section>
  );
}

/** Phones and tablets: one card at a time, changing by itself until it is touched. */
export function QuoteCarousel({ reviews }: { reviews: FeaturedReview[] }) {
  const slides = slidesOf(reviews);
  const n = slides.length;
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

  return (
    <section className="m-quotes" aria-roledescription="carousel" aria-label={reviews.length ? "Customer reviews" : "Store facts"}>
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
        {slides.map((s, i) => (
          <QuoteCard key={"rating" in s ? s.id : s.name} s={s} className={i === cur ? "is-current" : ""} />
        ))}
      </div>
      <div className="m-quotes-dots">
        {slides.map((s, i) => (
          <button
            key={"rating" in s ? s.id : s.name}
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
    </section>
  );
}
