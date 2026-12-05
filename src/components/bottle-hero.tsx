"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { inr, productHref } from "@/lib/format";
import type { Product } from "@/lib/types";
import { Icon } from "./icon";
import { useShop } from "./shop-provider";

// The home hero, now a bottle shelf: the same coverflow as the old pack hero.
// [x in card widths, y, tilt, scale, opacity, z] for 0, 1, 2 and 3+ steps from the centre card.
const POS = [
  [0, 0, 0, 1, 1, 10],
  [1, 0.14, 12, 0.58, 1, 9],
  [1.78, 0.36, 22, 0.48, 1, 8],
  [2.4, 0.6, 30, 0.4, 0, 7],
] as const;
/** Desktop only, and it stops for good once the shopper touches the carousel (NN/g, Baymard). */
const AUTO_MS = 7000;

function cardStyle(i: number, cur: number, n: number): React.CSSProperties {
  let d = i - cur;
  if (d > n / 2) d -= n;
  if (d < -n / 2) d += n;
  const a = Math.min(Math.abs(d), 3);
  const sg = d < 0 ? -1 : 1;
  const [x, y, t, sc, op, z] = POS[a];
  return { "--x": x * sg, "--y": y, "--tilt": `${t * sg}deg`, "--scale": sc, opacity: op, zIndex: z, pointerEvents: a >= 3 ? "none" : undefined } as React.CSSProperties;
}

function dayAfter(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("en-IN", { weekday: "long", timeZone: "Asia/Kolkata" });
}

export function BottleHero({ items }: { items: Product[] }) {
  const [cur, setCur] = useState(0);
  const [drag, setDrag] = useState(0);
  const [touched, setTouched] = useState(false);
  const start = useRef<{ x: number; t: number } | null>(null);
  const hero = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = hero.current;
    if (!el) return;
    const fit = () => {
      const st = el.querySelector<HTMLElement>(".m-hero-stage");
      const b = el.querySelector<HTMLElement>(".m-hero-buy");
      if (!st || !b) return;
      el.style.setProperty("--foot-anchor", `${Math.max(0, st.offsetHeight - (b.offsetTop + b.offsetHeight) - 18)}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const n = items.length;
  useEffect(() => {
    if (touched || n < 2) return;
    if (!window.matchMedia("(min-width: 1024px) and (hover: hover)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = window.setInterval(() => setCur((c) => (c + 1) % n), AUTO_MS);
    return () => window.clearInterval(t);
  }, [touched, n]);
  const { add } = useShop();
  const p = items[cur];
  if (!p) return null;
  const go = (i: number) => {
    setTouched(true);
    setCur(((i % n) + n) % n);
  };

  return (
    <section
      ref={hero}
      className="m-hero m-hero--bottles"
      aria-roledescription="carousel"
      aria-label="Bottles and tumblers"
      onMouseEnter={() => setTouched(true)}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") go(cur + 1);
        if (e.key === "ArrowLeft") go(cur - 1);
      }}
    >
      <div className="m-hero-titlerow">
        <section className="m-facts" aria-label="Store facts">
          <figure className="m-fact m-fact--l">
            <Link className="m-fact-hit" href="/visit-our-store" aria-label="Visit our store in Honer Vivantis" />
            <blockquote className="m-fact-text">See every bottle in person before you order.</blockquote>
            <figcaption className="m-fact-foot">
              <span className="m-fact-icon">
                <Icon name="store" size={13} />
              </span>
              <span className="m-fact-who">
                <span className="m-fact-name">Visit our store</span>
                <span className="m-fact-where">Honer Vivantis</span>
              </span>
            </figcaption>
          </figure>
          <figure className="m-fact m-fact--r">
            <Link className="m-fact-hit" href="/help/shipping" aria-label="Pickup and delivery times" />
            <blockquote className="m-fact-text" suppressHydrationWarning>
              Order today, ready by {dayAfter(2).split(",")[0]}. Wrapped by hand.
            </blockquote>
            <figcaption className="m-fact-foot">
              <span className="m-fact-icon">
                <Icon name="clock" size={13} />
              </span>
              <span className="m-fact-who">
                <span className="m-fact-name">Ready in 48 h</span>
                <span className="m-fact-where">24 h rush if stock allows</span>
              </span>
            </figcaption>
          </figure>
        </section>
        <div className="m-hero-title">
          <h1 className="m-h1 m-hero-name" key={`n${cur}`} aria-live="polite">
            {p.name}
          </h1>
        </div>
      </div>

      <div
        className={`m-hero-stage ${drag !== 0 ? "is-dragging" : ""}`}
        style={{ "--drag": `${drag}px` } as React.CSSProperties}
        onPointerDown={(e) => {
          start.current = { x: e.clientX, t: Date.now() };
        }}
        onPointerMove={(e) => {
          if (start.current && (e.pointerType !== "mouse" || e.buttons)) setDrag((e.clientX - start.current.x) * 0.6);
        }}
        onPointerUp={(e) => {
          const s = start.current;
          start.current = null;
          setDrag(0);
          if (!s) return;
          const dx = e.clientX - s.x;
          if (Math.abs(dx) > 40) go(cur + (dx < 0 ? 1 : -1));
        }}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
      >
        {items.map((b, i) => (
          <div key={b.sku} className={`m-hero-card ${i === cur ? "is-current" : ""}`} style={cardStyle(i, cur, n)}>
            <div className="m-hero-media">
              <div className="m-hero-drift">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.photoUrl ?? b.art ?? ""} alt="" draggable={false} decoding="async" loading={i === 0 ? "eager" : "lazy"} />
              </div>
            </div>
            {i === cur ? (
              <Link className="m-hero-hit" href={productHref(b.sku)} draggable={false} aria-label={`Open ${b.name}`} />
            ) : (
              <button className="m-hero-hit" onClick={() => go(i)} aria-label={`Show ${b.name}`} />
            )}
          </div>
        ))}
        <div className="m-hero-buy">
          {p.percent_off >= 5 && (
            <>
              <p className="m-hero-deal">
                <span className="m-hero-pct">
                  {p.percent_off}
                  <small>%</small>
                </span>
                <span className="m-hero-off">Off</span>
              </p>
              <span className="m-hero-rule" />
            </>
          )}
          <p className="m-hero-prices">
            {p.mrp && (
              <s>
                <span className="m-sr">MRP </span>
                {inr(p.mrp)}
              </s>
            )}
            <b>
              <span className="m-sr">Now </span>
              {inr(p.price)}
            </b>
            {p.availability === "few_left" && <small>Only {p.left} left</small>}
          </p>
          <button
            className="m-hero-add"
            aria-label={`Add ${p.name} to cart`}
            onClick={() =>
              add(
                {
                  key: `product:${p.sku}:${Date.now().toString(36)}`,
                  kind: "product",
                  ref: p.sku,
                  name: p.name,
                  price: p.price,
                  qty: 1,
                  image: p.photoUrl ?? p.art,
                  parts: [{ sku: p.sku, qty: 1 }],
                  bulk: p.sections.includes("return-gifts"),
                },
                `Added ${p.name}`,
              )
            }
          >
            <Icon name="bag" size={18} />
          </button>
        </div>
      </div>
    </section>
  );
}
