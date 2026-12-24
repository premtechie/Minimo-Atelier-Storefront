"use client";

/*
 * Product page pieces that react to the shopper: the gallery, the buy box and
 * "Goes well with". Markup and class names mirror the approved design (its
 * mm- classes are d- here; their rules live in styles/design/pdp.css).
 */

import { ComparePrice } from "./compare-sheet";
import type { Compare } from "@/lib/compare";
import { SafeImg } from "./safe-img";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { addOnLine, type AddOn, type CartLine, type CartPart } from "@/lib/cart";
import { inr } from "@/lib/format";
import { BULK_RULES, bulkRate, COMBO_RATE } from "@/lib/merch";
import { waLink } from "@/lib/whatsapp";
import { DeliveryCheck } from "./delivery-check";
import { SHIP_FROM } from "@/lib/delivery";
import { FREE_DELIVERY_FROM } from "@/lib/merch";
import { Icon, type IconName } from "./icon";
import { useShop } from "./shop-provider";
import { noteSeen } from "./site-tracking";
import { COD_ON } from "@/lib/cod";
import { ShippingReturns } from "./shipping-returns";
import { useCheckout } from "./cart-drawer";
import { PayMarks } from "./pay-marks";

export type GalleryImage = { src: string; alt: string; sample: boolean; fallback?: string | null };

/** `grid`: on a computer every photo shows at once, two across, beside the buy box. Phones keep the swipe. */
export function Gallery({ images, wishId, name, fast, grid }: { images: GalleryImage[]; wishId: string; name: string; fast?: boolean; grid?: boolean }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const { wish, toggleWish, ready, toast } = useShop();
  const [zoom, setZoom] = useState(false);
  const share = async () => {
    const url = location.origin + location.pathname;
    if (navigator.share) return void navigator.share({ title: name, url }).catch(() => {});
    try {
      await navigator.clipboard.writeText(url);
      toast("Link copied");
    } catch {
      toast("Copy the link from your browser's address bar");
    }
  };
  const on = ready && wish.has(wishId);
  const many = images.length > 1;
  // A carousel when there is more than one photo: arrows, the counter and the
  // keyboard wrap round from the last photo to the first and back.
  // While a smooth scroll we started is still moving, the slides it passes
  // must not change the counter, and a second click counts from where it is going.
  const heading = useRef<number | null>(null);
  const go = (i: number) => {
    const n = images.length;
    const to = ((i % n) + n) % n;
    const g = track.current;
    heading.current = to;
    if (g) g.scrollTo({ left: g.clientWidth * to, behavior: "smooth" });
    setAt(to);
  };
  const step = (d: number) => go((heading.current ?? at) + d);
  return (
    <div className={`d-gallery${grid ? " d-gallery--grid" : ""}`}>
      <div className="d-gallery-main">
        <div>
          <div
            className="d-gal-track"
            ref={track}
            tabIndex={0}
            role="region"
            aria-label={many ? `Photos of ${name}, ${images.length} in all. Use the arrow keys or swipe for more` : `Photo of ${name}`}
            onKeyDown={(e) => {
              if (e.key === "Enter") return setZoom(true);
              if (!many) return;
              if (e.key === "ArrowRight") step(1);
              else if (e.key === "ArrowLeft") step(-1);
              else return;
              e.preventDefault();
            }}
            onPointerDown={() => (heading.current = null)}
            onWheel={() => (heading.current = null)}
            onScroll={(e) => {
              const g = e.currentTarget;
              const now = Math.round(g.scrollLeft / Math.max(1, g.clientWidth));
              if (heading.current !== null) {
                if (Math.abs(g.scrollLeft - heading.current * g.clientWidth) < 2) heading.current = null;
                return;
              }
              setAt(now);
            }}
          >
            {images.map((im, i) => (
              <div
                className="d-gal-slide"
                key={im.src + i}
                onClick={() => {
                  go(i);
                  setZoom(true);
                }}
              >
                <SafeImg src={im.src} fallback={im.fallback} alt={i === 0 ? im.alt : ""} loading={i === 0 ? "eager" : "lazy"} decoding="async" draggable={false} />
                {im.sample && <span className="m-sample">Sample picture</span>}
              </div>
            ))}
          </div>
        </div>
        {many && (
          <>
            <button type="button" className="d-gal-nav d-gal-nav--prev" aria-label="Previous photo" onClick={() => step(-1)}>
              <Icon name="chevL" size={20} />
            </button>
            <button type="button" className="d-gal-nav d-gal-nav--next" aria-label="Next photo" onClick={() => step(1)}>
              <Icon name="chevR" size={20} />
            </button>
            <span className="d-gal-count" aria-live="polite">
              {at + 1} / {images.length}
            </span>
            {images.length <= 10 && (
              <div className="d-gallery-dots" aria-hidden="true">
                {images.map((_, i) => (
                  <i key={i} className={i === at ? "on" : ""} />
                ))}
              </div>
            )}
          </>
        )}
        <button
          type="button"
          className="d-card-btn d-gal-heart"
          aria-pressed={on}
          aria-label={on ? `Remove ${name} from wishlist` : `Save ${name}`}
          onClick={() => toggleWish(wishId, name)}
        >
          <Icon name="heart" size={17} />
        </button>
        <button type="button" className="d-card-btn d-gal-share" aria-label={`Share ${name}`} onClick={() => void share()}>
          <svg width={17} height={17} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <circle cx="18" cy="5" r="3" />
            <circle cx="6" cy="12" r="3" />
            <circle cx="18" cy="19" r="3" />
            <path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" />
          </svg>
        </button>
      </div>
      {zoom && <Zoom images={images} at={at} step={step} name={name} onClose={() => setZoom(false)} />}
      <div className="d-gallery-thumbs">
        <div className="d-thumbs-scroll">
          {images.map((im, i) => (
            <button type="button" key={im.src + i} className="d-thumb" aria-pressed={i === at} aria-label={`Photo ${i + 1}`} onClick={() => go(i)}>
              <SafeImg src={im.src} fallback={im.fallback} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      </div>
      {!grid && <PromiseTiles className="d-pdp-promise--side" fast={fast} />}
    </div>
  );
}

/** A photo filling the screen, opened by a tap on it. */
function Zoom({ images, at, step, name, onClose }: { images: GalleryImage[]; at: number; step: (d: number) => void; name: string; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const x0 = useRef<number | null>(null);
  useEffect(() => {
    // A modal dialog keeps the keyboard inside, closes on Escape and gives the focus back.
    box.current?.showModal();
  }, []);
  const im = images[at];
  const many = images.length > 1;
  return (
    <dialog
      ref={box}
      className="d-zoom"
      aria-label={`Photo ${at + 1} of ${images.length}, ${name}`}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && box.current?.close()}
      onKeyDown={(e) => {
        if (many && e.key === "ArrowRight") step(1);
        if (many && e.key === "ArrowLeft") step(-1);
      }}
      onPointerDown={(e) => (x0.current = e.clientX)}
      onPointerUp={(e) => {
        const dx = x0.current === null ? 0 : e.clientX - x0.current;
        x0.current = null;
        if (many && Math.abs(dx) > 50) step(dx < 0 ? 1 : -1);
      }}
    >
      <SafeImg key={im.src} src={im.src} fallback={im.fallback} alt={im.alt} draggable={false} />
      <span className="d-gal-count">
        {at + 1} / {images.length}
      </span>
      <button type="button" className="d-zoom-btn d-zoom-x" aria-label="Close photo" onClick={() => box.current?.close()}>
        <Icon name="x" size={18} />
      </button>
      {many && (
        <>
          <button type="button" className="d-zoom-btn d-zoom-prev" aria-label="Previous photo" onClick={() => step(-1)}>
            <Icon name="chevL" size={20} />
          </button>
          <button type="button" className="d-zoom-btn d-zoom-next" aria-label="Next photo" onClick={() => step(1)}>
            <Icon name="chevR" size={20} />
          </button>
        </>
      )}
    </dialog>
  );
}

const PROMISE: [IconName, string, string][] = [
  ["clock", "Packed", "in 48 h"],
  ["pin", "Ships from", "Hyderabad"],
  ["gift", "Gift-wrapped", "by hand"],
  ["truck", "Delivery", "across India"],
];
/** Bottles ship in 24 h instead of the usual 48 h packing. */
const FAST: [IconName, string, string] = ["clock", "Ships in", "24 h"];
export function PromiseTiles({ className, fast }: { className: string; fast?: boolean }) {
  return (
    <ul className={`d-pdp-promise ${className}`}>
      {(fast ? [FAST, ...PROMISE.slice(1)] : PROMISE).map(([i, a, b]) => (
        <li className="d-pdp-promise-tile" key={a}>
          <Icon name={i} size={22} />
          <span>
            {a}
            <br />
            {b}
          </span>
        </li>
      ))}
    </ul>
  );
}

export type BuyItem = {
  kind: CartLine["kind"];
  ref: string;
  name: string;
  /** Price of one unit today, from the admin. */
  price: number;
  image: string | null;
  parts: CartPart[];
  detail?: string;
  /** Most units today's stock allows (Infinity when plenty). */
  max: number;
  /** Return-gift items get guest-count chips and the bulk offer. */
  bulk: boolean;
  /** Packs take a name for the wish tags. */
  nameTag: boolean;
  /** The admin's MRP, shown struck through when it is above today's price. */
  mrp?: number | null;
  /** A gift hamper: never earns free delivery. */
  hamper?: boolean;
  /** A bottle: ships in 24 h rather than being packed in 48 h. */
  fast?: boolean;
  /** A ready-made return gift combo: COMBO_RATE off the items total, on top of the bulk offer. */
  combo?: boolean;
  /** What it is made of, shown under the offer ("Material · Steel"). */
  material?: string | null;
};

type Offer = { icon: IconName; eyebrow: string; title: string; sub: string; tag: string; on: boolean };

/**
 * The shop's offers as tickets under the price, one at a time with the next
 * peeking in. They move on by themselves until the shopper touches them.
 * Only real ones: free delivery from its mark, and Cash on Delivery where it is on.
 */
function Offers({ free }: { free: boolean }) {
  const list: Offer[] = [
    { icon: "truck", eyebrow: "Minimo offer", title: "Free delivery", sub: free ? "On this order" : `On orders from ${inr(FREE_DELIVERY_FROM)}`, tag: free ? "Applied" : `${inr(FREE_DELIVERY_FROM)}+`, on: free },
    ...(COD_ON ? [{ icon: "box" as IconName, eyebrow: "Cash on Delivery", title: "Pay on arrival", sub: "Pick it at checkout", tag: "Available", on: true }] : []),
  ];
  const n = list.length;
  const rail = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(false);
  const show = (i: number) => {
    const r = rail.current;
    const el = r?.children[i] as HTMLElement | undefined;
    if (r && el) r.scrollTo({ left: el.offsetLeft - r.offsetLeft, behavior: "smooth" });
  };
  useEffect(() => {
    if (held || n < 2 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setTimeout(() => show((at + 1) % n), 5000);
    return () => clearTimeout(t);
  }, [at, held, n]);
  return (
    <div className="d-offers" onPointerDown={() => setHeld(true)} onFocus={() => setHeld(true)}>
      <div
        className="d-offers-rail"
        ref={rail}
        data-many={n > 1 ? "" : undefined}
        role="group"
        aria-label="Offers"
        onScroll={(e) => {
          const r = e.currentTarget;
          const end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 4;
          setAt(end ? n - 1 : Math.min(n - 1, Math.round(r.scrollLeft / Math.max(1, r.clientWidth * 0.88))));
        }}
      >
        {list.map((o) => (
          <div className={`d-offer ${o.on ? "is-on" : ""}`} key={o.title}>
            <span className="d-offer-icon" aria-hidden="true">
              <Icon name={o.icon} size={24} />
            </span>
            <span className="d-offer-body">
              <span className="d-offer-eyebrow">{o.eyebrow}</span>
              <span className="d-offer-title">{o.title}</span>
              <span className="d-offer-sub">{o.sub}</span>
            </span>
            <span className="d-offer-tag">
              {o.on && <Icon name="check" size={14} />} {o.tag}
            </span>
          </div>
        ))}
      </div>
      {n > 1 && (
        <div className="d-offers-dots">
          {list.map((o, i) => (
            <button type="button" key={o.title} className={i === at ? "is-on" : ""} aria-label={`Offer ${i + 1} of ${n}`} aria-current={i === at} onClick={() => show(i)} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The line under the buttons: how the shopper can pay, and who takes the payment. */
function PayStrip() {
  return (
    <p className="d-paystrip">
      <span>{COD_ON ? "All payment modes and COD available" : "UPI, cards, netbanking and wallets"}</span>
      <span className="d-paystrip-by">
        <Icon name="lock" size={12} /> <span>Secured by</span> <b>Razorpay</b>
      </span>
    </p>
  );
}

const [[TOP_N, TOP_R], [LOW_N, LOW_R]] = BULK_RULES;
const CHIPS = [10, 15, 20, 25, 30];

const pct = (r: number) => Math.round(r * 100);

function Ticket({ q, set, max }: { q: number; set: (n: number) => void; max: number }) {
  const rate = bulkRate(q);
  const target = q < LOW_N ? LOW_N : TOP_N;
  // A step past today's stock isn't offered.
  const need = q < LOW_N ? LOW_N - q : q < TOP_N && TOP_N <= max ? TOP_N - q : 0;
  return (
    <div className="d-ticket-wrap d-ticket-in" key={`${rate}-${need}`}>
      <button type="button" className="d-ticket" onClick={() => set(target)} aria-label={`Bulk offer: ${need ? `add ${need} more for ${pct(q < LOW_N ? LOW_R : TOP_R)}% off` : "best bulk price unlocked"}`}>
        <span className="d-ticket-stub">
          <span className="d-ticket-stamp">
            <strong>{pct(rate || LOW_R)}%</strong>
            <small>Off</small>
          </span>
        </span>
        <span className="d-ticket-body">
          <span className="d-ticket-eyebrow">{rate ? "Bulk price applied" : "Bulk offer"}</span>
          <span className="d-ticket-cond">{need ? `Add ${need} more for ${pct(q < LOW_N ? LOW_R : TOP_R)}% off` : q >= TOP_N ? "Best bulk price unlocked" : "Bulk price applied"}</span>
        </span>
        <span className="d-ticket-code">
          <span className="d-ticket-code-face">
            {rate ? (
              <>
                <Icon name="check" size={13} /> Applied
              </>
            ) : (
              `${LOW_N}+ GUESTS`
            )}
          </span>
          <span className="d-ticket-code-face">Set</span>
        </span>
      </button>
    </div>
  );
}

export function BuyBox({
  item,
  eyebrow,
  badge,
  title,
  rating,
  compare,
  picker,
}: {
  item: BuyItem;
  eyebrow: string;
  badge: string | null;
  title: string;
  rating?: ReactNode;
  compare?: Compare;
  /** The variant picker, under the price. */
  picker?: ReactNode;
}) {
  const { add, cart, setQty, remove, ready } = useShop();
  const { buyOnly, starting } = useCheckout();
  const start = item.bulk ? Math.min(20, item.max) : 1;
  const [q, setQ] = useState(Math.max(1, start));
  const [name, setName] = useState("");
  // The sticky Add to cart / Buy now bar shows whenever the main buttons are
  // off screen (still below on a phone's first screen, or scrolled past).
  const ctaRef = useRef<HTMLDivElement>(null);
  const [float, setFloat] = useState(false);
  useEffect(() => {
    const el = ctaRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setFloat(!e.isIntersecting), { rootMargin: "-60px 0px -40px 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  // So a WhatsApp chat started here, or later from the menu, names this product.
  useEffect(() => {
    if (item.kind !== "product" && item.kind !== "pack") return;
    noteSeen({ item: { kind: item.kind, code: item.ref, name: item.name, detail: item.detail, url: location.origin + location.pathname } });
  }, [item.kind, item.ref, item.name, item.detail]);
  // Set when the shopper asks for more than today's stock; cleared when they go below it.
  const [over, setOver] = useState(false);
  const soldOut = item.max < 1;
  const note = item.nameTag && name.trim() ? name.trim() : undefined;
  const inCart = ready ? cart.find((l) => l.kind === item.kind && l.ref === item.ref && (l.note ?? "") === (note ?? "") && (l.detail ?? "") === (item.detail ?? "")) : undefined;
  // Return gifts and packs pick how many before adding. A single gift is added
  // straight away; then, for both, Add to cart itself becomes the stepper that
  // changes the cart, and one less than 1 takes it out.
  const counted = item.bulk || item.kind === "pack";
  const qn = inCart ? inCart.qty : q;
  const set = (n: number) => {
    const want = Math.min(999, Math.max(1, Math.round(n) || 1));
    setOver(want > item.max);
    const v = Math.max(1, Math.min(item.max, want));
    if (inCart && n < 1) return remove(inCart.key);
    if (inCart) setQty(inCart.key, v);
    else setQ(v);
  };
  const rate = (item.combo ? COMBO_RATE : 0) + (item.bulk ? bulkRate(qn) : 0);
  const now = item.price * (1 - rate);
  // Courier prices from Velocity's rates (lib/delivery.ts); a single gift over
  // the free-delivery mark ships free, as the admin charges it.
  const freeShip = item.kind === "product" && !item.bulk && !item.hamper && now >= FREE_DELIVERY_FROM;

  const line = (): CartLine => ({
    key: `${item.kind}:${item.ref}:${Date.now().toString(36)}`,
    kind: item.kind,
    ref: item.ref,
    name: item.name,
    price: item.price,
    qty: q,
    image: item.image,
    parts: item.parts,
    detail: item.detail,
    note,
    bulk: item.bulk,
    ...(item.hamper ? { hamper: true } : {}),
    ...(item.combo ? { combo: true } : {}),
  });
  const addNow = () => void add(line());
  // Buy Now stays on this page: Razorpay opens over it for this product only,
  // at the count and colour shown. Anything else in the cart waits there.
  const buyNow = () => void buyOnly(inCart ?? line());
  const unit = item.kind === "pack" ? "per guest" : "per piece";
  const more = item.combo ? "% more off" : "% off";
  // A bulk step past today's stock can't be reached, so it isn't offered.
  const next = qn < LOW_N && LOW_N <= item.max ? `Add ${LOW_N - qn} more for ${pct(LOW_R)}${more}.` : qn < TOP_N && TOP_N <= item.max ? `Add ${TOP_N - qn} more for ${pct(TOP_R)}${more}.` : qn >= TOP_N ? "Best bulk price applied." : "";
  const save = item.price * qn * rate;
  // Say the stock limit here, before the cart, once the shopper asks for more
  // than there is (the plus at the limit, or typing a bigger number).
  const capped = Number.isFinite(item.max) && item.max > 0;
  const atCap = capped && over && qn >= item.max;
  const stock = atCap ? (item.kind === "pack" ? `We can make only ${item.max} today.` : `Only ${item.max} in stock.`) : null;

  return (
    <div className="d-pdp-buybox">
      <div className="d-pdp-group">
        <div className="d-pdp-topline">
          <p className="d-eyebrow">{eyebrow}</p>
          {badge && (
            <span className="d-pdp-badge">
              {badge === "Trending" && (
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 3q1 4 4 6.5t3 5.5a7 7 0 0 1-14 0 5 5 0 0 1 1-3 2.5 2.5 0 0 0 5 0c0-2-1.5-3-1.5-5q0-2 2.5-4" />
                </svg>
              )}
              {badge}
            </span>
          )}
        </div>
        <h1 className="d-pdp-title">{title}</h1>
        {rating}
      </div>
      <div className="d-pdp-group">
        <p className="d-pdp-pricerow">
          <span className="d-pdp-now">{inr(now)}</span>
          {rate > 0 ? (
            <>
              <s className="d-pdp-was">{inr(item.price)}</s>
              <span className="d-pdp-off">{pct(rate)}% off</span>
            </>
          ) : (
            item.mrp != null &&
            item.mrp > item.price && (
              <>
                <s className="d-pdp-was" aria-label={`MRP ${inr(item.mrp)}`}>
                  {inr(item.mrp)}
                </s>
                <span className="d-pdp-off">{pct(1 - item.price / item.mrp)}% off</span>
              </>
            )
          )}
          {item.bulk || item.kind === "pack" ? <span className="d-pdp-per">{unit}</span> : null}
        </p>
        <p className="d-pdp-tax">(Incl. of all taxes)</p>
        {!soldOut && item.kind === "product" && !item.bulk && !item.hamper ? (
          <Offers free={freeShip} />
        ) : !soldOut && (
          <p className="d-pdp-delline">
            <Icon name="truck" size={15} />
            <span>
              {freeShip ? "Free delivery across India" : `Delivery across India from ${inr(SHIP_FROM.hyd)}`}
            </span>
          </p>
        )}
        {item.material && (
          <p className="d-pdp-attr">
            Material <span aria-hidden="true">·</span> <b>{item.material}</b>
          </p>
        )}
        {compare && <ComparePrice compare={compare} sku={item.ref} name={item.name} soldOut={soldOut} inCart={!!inCart} fast={item.fast} buying={starting} onAdd={addNow} onBuy={buyNow} />}
        {item.bulk && !soldOut && item.max >= LOW_N && (
          <div className="d-pdp-offers">
            <div className="d-ticket-rail">
              <Ticket q={qn} set={set} max={item.max} />
            </div>
          </div>
        )}
      </div>

      {picker}

      {!soldOut && counted && (
        <div className="d-pdp-group d-pdp-qty">
          <div className="d-qty-head">
            <span className="d-opt-lbl" id="qty-lbl">
              {item.kind === "pack" ? "Guests" : "Quantity"}
            </span>
            {!inCart && (
              <div className="d-qstep sm" role="group" aria-labelledby="qty-lbl">
                <button type="button" onClick={() => set(qn - 1)} disabled={qn <= 1} aria-label="One less">
                  <Icon name="minus" size={15} />
                </button>
                <input inputMode="numeric" value={qn} onChange={(e) => set(Number(e.target.value.replace(/\D/g, "")))} aria-label={item.kind === "pack" ? "Guests" : "Quantity"} />
                <button type="button" onClick={() => set(qn + 1)} disabled={qn >= 999} aria-label="One more">
                  <Icon name="plus" size={15} />
                </button>
              </div>
            )}
          </div>
          {item.bulk && (
            <div className="d-qty-row">
              <div className="d-chips">
                {CHIPS.filter((n) => n <= item.max).map((n) => (
                  <button key={n} type="button" className={`d-chip ${n === qn ? "is-on" : ""}`} onClick={() => set(n)}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          )}
          {item.bulk ? (
            <p className="d-bulk-live" aria-live="polite">
              <b>{inr(item.price)} each</b> · {qn} pcs = <b>{inr(item.price * qn - save)}</b>
              {save > 0 && (
                <>
                  {" "}
                  · <span className="save">you save {inr(save)}</span>
                </>
              )}
              {next && (
                <>
                  <br />
                  <span className="muted small">{next}</span>
                </>
              )}
            </p>
          ) : null}
        </div>
      )}

      {item.nameTag && !soldOut && (
        <div className="d-pdp-group">
          <label className="d-opt-lbl" htmlFor="tagname">
            Name on the wish tags <span>{name.length}/12</span>
          </label>
          <div className="d-pin-field d-name-field">
            <Icon name="pen" size={16} />
            <input id="tagname" maxLength={12} placeholder="e.g. Aarav" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
          </div>
          <p className="d-name-prev" aria-live="polite">
            {name.trim() ? `Thank you for coming to ${name.trim()}'s party` : ""}
          </p>
        </div>
      )}

      {soldOut ? (
        <p className="d-bulk-live">Sold out right now. Ask us on WhatsApp and we&apos;ll tell you when it&apos;s back.</p>
      ) : (
        <div className="d-pdp-cta-row d-pdp-cta-row--pair" ref={ctaRef}>
          {inCart ? (
            <Stepper qty={inCart.qty} what={item.name} set={set} />
          ) : (
            <button type="button" className="d-addcart" onClick={addNow}>
              <Icon name="bag" size={18} /> Add to cart
            </button>
          )}
          <button type="button" className="d-liquid-btn d-liquid-btn--buy" onClick={buyNow} disabled={starting} aria-busy={starting}>
            <span className="d-liquid-btn-label">
              {starting ? (
                "Processing"
              ) : (
                <>
                  <Icon name="bolt" size={16} /> Buy Now
                  <PayMarks />
                </>
              )}
            </span>
          </button>
        </div>
      )}
      {!soldOut && stock && (
        <p className="d-pdp-stock" role="status">
          {stock}
          {atCap && (
            <>
              {" "}
              <a data-wa-source="Product: need more than in stock" href={waLink(`Hi Minimo, I need more than ${item.max} × ${item.name}${item.detail ? ` (${item.detail})` : ""}. Can you arrange more?`)} target="_blank" rel="noopener">
                Need more? Ask us on WhatsApp
              </a>
            </>
          )}
        </p>
      )}
      {!soldOut && <PayStrip />}
      <a className="d-pdp-ask" data-wa-source="Product: ask on WhatsApp" href={waLink(`Hi Minimo, I'd like ${qn} × ${item.name}.`)} target="_blank" rel="noopener">
        Ask on WhatsApp
      </a>
      {item.kind === "pack" && (
        <>
          {" "}
          <Link className="d-pdp-ask d-pdp-custom" href={`/build?from=${item.ref}`}>
            Customise this pack
          </Link>
        </>
      )}
      <ShippingReturns single={item.kind === "product" && !item.bulk && !item.hamper} fast={item.fast}>
        <DeliveryCheck pieces={item.parts.map((p) => ({ sku: p.sku, qty: p.qty * qn }))} />
      </ShippingReturns>
      <PromiseTiles className="d-pdp-promise--main" fast={item.fast} />

      {!soldOut && (
        // The sticky bar: the photo and the same two buttons as above, while those are off screen.
        <div className={`d-pdp-sticky ${float ? "show" : ""}`} aria-hidden={!float} inert={!float}>
          <span className="d-pdp-sticky-pic">{item.image && <SafeImg src={item.image} alt="" loading="lazy" decoding="async" />}</span>
          {inCart ? (
            <Stepper qty={inCart.qty} what={item.name} set={set} />
          ) : (
            <button type="button" className="d-addcart" onClick={addNow}>
              Add to cart
            </button>
          )}
          <button type="button" className="d-liquid-btn d-liquid-btn--buy" onClick={buyNow} disabled={starting}>
            <span className="d-liquid-btn-label">
              {starting ? (
                "Processing"
              ) : (
                <>
                  <Icon name="bolt" size={15} /> Buy Now
                </>
              )}
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

/** Takes the Add to cart button's place once the item is in the cart; the number can be typed too. */
function Stepper({ qty, what, set }: { qty: number; what: string; set: (n: number) => void }) {
  return (
    <div className="d-qstep d-qstep--slot" role="group" aria-label={`Quantity of ${what} in your cart`}>
      <button type="button" onClick={() => set(qty - 1)} aria-label={qty > 1 ? "One less" : "Remove from cart"}>
        <Icon name="minus" size={16} />
      </button>
      <input inputMode="numeric" value={qty} onChange={(e) => set(Math.max(1, Number(e.target.value.replace(/\D/g, ""))))} aria-label="Quantity in your cart" />
      <button type="button" onClick={() => set(qty + 1)} aria-label="One more">
        <Icon name="plus" size={16} />
      </button>
    </div>
  );
}

/** "Goes well with": tick the add-ons and add them in one go. */
export function Pairs({ self, pairs }: { self: { name: string; price: number; img: string }; pairs: AddOn[] }) {
  const { add, cart, ready, setPanel } = useShop();
  const { suggest } = useCheckout();
  // The cart panel offers these first while the shopper is on this page.
  useEffect(() => suggest(pairs), [pairs, suggest]);
  // Nothing is ticked until the shopper picks it: add-ons are a choice, never a default.
  const [on, setOn] = useState<Set<string>>(() => new Set());
  // Add-ons already in the cart are marked as such and never added a second time.
  const held = new Set(ready ? cart.filter((l) => l.kind === "product").map((l) => l.ref) : []);
  const picked = pairs.filter((p) => on.has(p.sku) && !held.has(p.sku));
  const anyHeld = pairs.some((p) => held.has(p.sku));
  const total = picked.reduce((s, p) => s + p.price, 0);
  return (
    <section className="d-pdp-pairs" aria-labelledby="h-pairs">
      <div className="d-care-inner">
        <div className="d-set">
          <h2 className="d-set-title" id="h-pairs">
            Goes well with
          </h2>
          <ul className="d-set-list">
            <li className="d-set-row">
              <span className="d-set-lock">
                <Icon name="check" size={12} />
              </span>
              <span className="d-set-link">
                <span className="d-set-thumb">
                  <SafeImg src={self.img} alt="" loading="lazy" />
                </span>
                <span className="d-set-name">
                  {self.name} <span className="d-set-this">· this item</span>
                </span>
              </span>
              <span className="d-set-price">{inr(self.price)}</span>
            </li>
            {pairs.map((x) => (
              <li className="d-set-row" key={x.sku}>
                {held.has(x.sku) ? (
                  <span className="d-set-lock" title="Already in your cart">
                    <Icon name="check" size={12} />
                  </span>
                ) : (
                <label className="d-set-check">
                  <input
                    type="checkbox"
                    checked={on.has(x.sku)}
                    aria-label={`Add ${x.name}`}
                    onChange={() => {
                      const n = new Set(on);
                      if (n.has(x.sku)) n.delete(x.sku);
                      else n.add(x.sku);
                      setOn(n);
                    }}
                  />
                </label>
                )}
                <Link className="d-set-link" href={x.href}>
                  <span className="d-set-thumb">
                    <SafeImg src={x.img} alt="" loading="lazy" />
                  </span>
                  <span className="d-set-name">
                    {x.name}
                    {held.has(x.sku) && <span className="d-set-this"> · in your cart</span>}
                  </span>
                </Link>
                <span className="d-set-price">{inr(x.price)}</span>
              </li>
            ))}
          </ul>
          <div className="d-set-foot">
            <p className="d-set-total">
              <span>
                {picked.length} add-on{picked.length === 1 ? "" : "s"}
              </span>
              <strong>{inr(total)}</strong>
            </p>
            {!picked.length && anyHeld ? (
              <button type="button" className="d-set-btn" onClick={() => setPanel(true)}>
                <span className="d-set-face">View cart</span>
              </button>
            ) : (
            <button
              type="button"
              className="d-set-btn"
              disabled={!picked.length}
              onClick={() => {
                add(picked.map((x) => addOnLine(x)));
                setOn(new Set());
              }}
            >
              <span className="d-set-face">
                Add {picked.length} to cart
              </span>
            </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
