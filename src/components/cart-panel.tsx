"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import {
  addOnLine,
  cartTotals,
  couponSaving,
  freeDelivery,
  lineName,
  lineRate,
  lineTotal,
  mrpGross,
  offerFor,
  shortages,
  unitPrice,
  type AddOn,
  type AppliedCoupon,
  type CartExtras,
  type CartLine,
  type PriceLookup,
} from "@/lib/cart";
import { COD_ON } from "@/lib/cod";
import { inr, packHref, plural, productHref } from "@/lib/format";
import { FREE_DELIVERY_FROM } from "@/lib/merch";
import { MAGIC_PAY } from "@/lib/pay";
import { useCheckout } from "./cart-drawer";
import { Icon } from "./icon";
import { SafeImg } from "./safe-img";
import { useShop } from "./shop-provider";

/** Asked for once per visit; a failed try is made again the next time the panel opens. */
let asked: Promise<CartExtras | null> | null = null;
const extras = () =>
  (asked ??= fetch("/api/cart/extras")
    .then((r) => (r.ok ? (r.json() as Promise<CartExtras>) : null))
    .catch(() => null)
    .then((d) => {
      if (!d || !Object.keys(d.items).length) asked = null;
      return d && Object.keys(d.items).length ? d : null;
    }));

const hrefOf = (l: CartLine) => (l.kind === "product" && l.ref ? productHref(l.ref) : l.kind === "pack" && l.ref ? packHref(l.ref) : "/cart");

export function CartPanel({ open, onClose, suggested }: { open: boolean; onClose: () => void; suggested: AddOn[] }) {
  const { cart, ready, add, setQty, remove, replace } = useShop();
  const { start, starting } = useCheckout();
  const [data, setData] = useState<CartExtras | null>(null);
  const [picking, setPicking] = useState<AddOn | null>(null);
  const [coupons, setCoupons] = useState(false);
  const [applied, setApplied] = useState<AppliedCoupon | null>(null);
  const back = useRef<HTMLButtonElement>(null);
  const bill = useRef<HTMLElement>(null);
  const sub = picking !== null || coupons;
  const closeSub = () => {
    setPicking(null);
    setCoupons(false);
  };

  useEffect(() => {
    if (open && !data) void extras().then((d) => d && setData(d));
  }, [open, data]);

  // Slide in after the first paint, so the very first opening moves too.
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setShown(open));
    return () => cancelAnimationFrame(r);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const from = document.activeElement as HTMLElement | null;
    document.documentElement.classList.add("m-lock");
    const t = setTimeout(() => back.current?.focus({ preventScroll: true }), 60);
    return () => {
      clearTimeout(t);
      document.documentElement.classList.remove("m-lock");
      if (from?.isConnected) from.focus({ preventScroll: true });
    };
  }, [open]);

  useEffect(() => {
    if (!open || starting) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (sub) {
        setPicking(null);
        setCoupons(false);
      } else onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, starting, sub, onClose]);

  const lookup = useMemo<PriceLookup | null>(() => {
    if (!data) return null;
    return (sku) => {
      const x = data.items[sku];
      return x ? { price: x[0], cap: x[1] ?? Infinity, mrp: x[2], name: sku } : undefined;
    };
  }, [data]);

  // Prices kept in the browser are never trusted: bring them up to today's.
  useEffect(() => {
    if (!ready || !lookup || !open) return;
    const today = cart.map((l) => unitPrice(l, lookup));
    if (cart.some((l, i) => today[i] !== null && today[i] !== l.price)) replace(cart.map((l, i) => (today[i] !== null ? { ...l, price: today[i] } : l)));
  }, [cart, lookup, open, ready, replace]);

  const gone = lookup ? cart.filter((l) => unitPrice(l, lookup) === null) : [];
  const live = cart.filter((l) => !gone.includes(l));
  const short = new Set(lookup ? shortages(live, lookup).map((s) => s.sku) : []);
  const t = cartTotals(live);
  const fd = freeDelivery(live, t.total, FREE_DELIVERY_FROM);
  const mrp = lookup ? Math.max(mrpGross(live, lookup), t.gross) : t.gross;
  const off = mrp - t.total;
  const saving = couponSaving(applied, t.total);
  const pay = t.total - saving;
  const saved = off + saving;
  const offers = offerFor(cart, [...suggested, ...(data?.pairs ?? [])]);
  const blocked = !live.length || gone.length > 0 || short.size > 0;
  const capOf = (l: CartLine) => (lookup ? Math.min(...l.parts.map((p) => Math.floor((lookup(p.sku)?.cap ?? 0) / p.qty))) : Infinity);

  const addOffer = (x: AddOn, choice?: string) => {
    track("cart_panel_add", { cart_panel_sku: x.sku });
    add(addOnLine(x, choice));
    setPicking(null);
  };

  return (
    <div className={`dz cd-root ${open && shown ? "is-open" : ""}`} inert={!open}>
      <div className="cd-shade" onClick={onClose} aria-hidden="true" />
      <div className="cd-panel" role="dialog" aria-modal="true" aria-label="Your cart" data-clarity-region="cart-panel">
        <header className="cd-head">
          <div className="cd-head-row">
            <button type="button" ref={back} className="cd-back" onClick={onClose} aria-label="Close cart">
              <Icon name="arrowL" size={20} />
            </button>
            <p className="cd-title" aria-live="polite">
              {fd.reached ? "Free delivery unlocked!" : fd.ok ? <>Add {inr(fd.left!)} more for free delivery</> : "Your cart"}
            </p>
          </div>
          {fd.ok && (
            <div className="cd-goal">
              <span className="cd-goal-bar" role="progressbar" aria-label="Progress to free delivery" aria-valuemin={0} aria-valuemax={FREE_DELIVERY_FROM} aria-valuenow={Math.min(FREE_DELIVERY_FROM, Math.round(t.total))}>
                <i style={{ width: `${Math.min(100, (t.total / FREE_DELIVERY_FROM) * 100)}%` }} />
              </span>
              <span className={`cd-goal-tag ${fd.reached ? "is-on" : ""}`}>
                <Icon name={fd.reached ? "check" : "truck"} size={13} /> Free delivery
              </span>
            </div>
          )}
        </header>
        <p className="cd-band">{COD_ON ? "Cash on Delivery available • Secure payment" : "Delivery across India • Secure payment"}</p>

        <div className="cd-body">
          {ready && !cart.length ? (
            <div className="cd-empty">
              <Icon name="bag" size={28} />
              <p>Your cart is empty</p>
              <Link className="cd-go" href="/shop/return-gifts" onClick={onClose}>
                Start shopping
              </Link>
            </div>
          ) : (
            <>
              <section className="cd-card" aria-labelledby="cd-h-items">
                <div className="cd-card-head">
                  <h2 id="cd-h-items">Review cart</h2>
                  <span>{plural(cart.length, "item", "items")}</span>
                </div>
                <ul className="cd-lines">
                  {/* The newest on top, so what was just added is in view. */}
                  {[...cart].reverse().map((l) => {
                    const cap = capOf(l);
                    const isGone = gone.includes(l);
                    const low = !isGone && l.parts.some((p) => short.has(p.sku));
                    const rate = lineRate(l);
                    const was = lookup && !isGone ? mrpGross([l], lookup) : l.price * l.qty;
                    return (
                      <li key={l.key} className="cd-line">
                        <Link className="cd-thumb" href={hrefOf(l)} onClick={onClose} tabIndex={-1} aria-hidden="true">
                          {l.image && <SafeImg src={l.image} alt="" loading="lazy" decoding="async" />}
                        </Link>
                        <div className="cd-line-txt">
                          <Link className="cd-line-name" href={hrefOf(l)} onClick={onClose}>
                            {lineName(l)}
                          </Link>
                          {l.detail && <span className="cd-line-sub">{l.detail}</span>}
                          {l.note && <span className="cd-line-sub">Name: {l.note}</span>}
                          {rate > 0 && <span className="cd-line-sub is-off">{Math.round(rate * 100)}% off applied</span>}
                          {isGone && <span className="cd-line-warn">No longer sold. Please remove it.</span>}
                          {low && <span className="cd-line-warn">{cap > 0 ? `Only ${cap} in stock` : "Sold out today"}</span>}
                        </div>
                        <div className="cd-line-end">
                          <b>{inr(lineTotal(l))}</b>
                          {was > lineTotal(l) && <s>{inr(was)}</s>}
                          <span className="cd-step" role="group" aria-label={`Quantity of ${lineName(l)}`}>
                            <button type="button" onClick={() => (l.qty > 1 && !isGone ? setQty(l.key, l.qty - 1) : remove(l.key))} aria-label={l.qty > 1 && !isGone ? `One less ${lineName(l)}` : `Remove ${lineName(l)}`}>
                              <Icon name={l.qty > 1 && !isGone ? "minus" : "trash"} size={14} />
                            </button>
                            <span aria-live="polite">{l.qty}</span>
                            <button type="button" onClick={() => setQty(l.key, l.qty + 1)} disabled={isGone || l.qty >= cap} aria-label={`One more ${lineName(l)}`}>
                              <Icon name="plus" size={14} />
                            </button>
                          </span>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>

              {MAGIC_PAY && (
                <button type="button" className="cd-card cd-coupon" onClick={() => setCoupons(true)}>
                  <span className={`cd-coupon-ic ${saving > 0 ? "is-on" : ""}`}>
                    <Icon name={saving > 0 ? "check" : "tag"} size={16} />
                  </span>
                  <span>
                    <b>{saving > 0 ? `${inr(saving)} saved with ${applied!.code}` : "Have a coupon?"}</b>
                    <small>{applied && !saving ? `Add ${inr(applied.min_bill - t.total)} more to use ${applied.code}` : "Coupons and offers"}</small>
                  </span>
                  <Icon name="chevR" size={18} />
                </button>
              )}

              {offers.length > 0 && (
                <section className="cd-card" aria-labelledby="cd-h-pairs">
                  <div className="cd-card-head">
                    <h2 id="cd-h-pairs">Pairs well with</h2>
                  </div>
                  <ul className="cd-pairs">
                    {offers.map((x) => (
                      <li key={x.sku}>
                        <span className="cd-pair-pic">
                          <Link href={x.href} onClick={onClose} tabIndex={-1} aria-hidden="true">
                            <SafeImg src={x.img} alt="" loading="lazy" decoding="async" />
                          </Link>
                          <button type="button" onClick={() => (x.choices.length > 1 ? setPicking(x) : addOffer(x))} aria-label={x.choices.length > 1 ? `Choose a ${(x.option ?? "option").toLowerCase()} of ${x.name}` : `Add ${x.name}`}>
                            <Icon name="plus" size={16} />
                          </button>
                        </span>
                        <Link className="cd-pair-name" href={x.href} onClick={onClose}>
                          {x.name}
                        </Link>
                        {x.choices.length > 1 && <small>{x.choices.length} options</small>}
                        <span className="cd-pair-price">
                          <b>{inr(x.price)}</b> {x.mrp && <s>{inr(x.mrp)}</s>}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <section className="cd-card" ref={bill} aria-labelledby="cd-h-bill">
                <div className="cd-card-head">
                  <h2 id="cd-h-bill">Bill summary</h2>
                </div>
                <dl className="cd-bill">
                  <div>
                    <dt>Item total ({plural(live.length, "item", "items")})</dt>
                    <dd>{inr(mrp)}</dd>
                  </div>
                  {off > 0 && (
                    <div className="is-off">
                      <dt>Discounts</dt>
                      <dd>− {inr(off)}</dd>
                    </div>
                  )}
                  {saving > 0 && (
                    <div className="is-off">
                      <dt>Coupon {applied!.code}</dt>
                      <dd>− {inr(saving)}</dd>
                    </div>
                  )}
                  <div>
                    <dt>Delivery</dt>
                    <dd>{fd.reached ? "Free" : "Added at checkout"}</dd>
                  </div>
                  <div className="cd-bill-total">
                    <dt>To pay</dt>
                    <dd>{inr(pay)}</dd>
                  </div>
                </dl>
                {saved > 0 && <p className="cd-saved">{inr(saved)} saved on the total!</p>}
              </section>
              <Link className="cd-full" href="/cart" onClick={onClose}>
                Add a gift note or see the full cart
              </Link>
            </>
          )}
        </div>

        {cart.length > 0 && (
          <footer className="cd-foot">
            <div className="cd-foot-row">
              <button type="button" className="cd-foot-sum" onClick={() => bill.current?.scrollIntoView({ behavior: "smooth", block: "end" })}>
                <b>{inr(pay)}</b>
                <span>View details</span>
              </button>
              <button type="button" className="cd-pay" disabled={blocked || starting} aria-busy={starting} onClick={() => void start(cart, saving > 0 ? applied!.code : undefined)}>
                {starting ? "Processing" : "Checkout"}
              </button>
            </div>
            <p className="cd-secured">
              <Icon name="lock" size={12} /> Secured by <b>Razorpay</b>
            </p>
          </footer>
        )}

        {sub && (
          <>
            <div className="cd-sub-shade" onClick={closeSub} aria-hidden="true" />
            <div className="cd-sub" role="dialog" aria-modal="true" aria-label={picking ? picking.name : "Coupons and offers"}>
              <div className="cd-sub-head">
                <h2>{picking ? picking.name : "Coupons and offers"}</h2>
                <button type="button" className="cd-back" onClick={closeSub} aria-label="Close">
                  <Icon name="x" size={18} />
                </button>
              </div>
              {picking ? (
                <ul className="cd-choices">
                  {picking.choices.map((c) => (
                    <li key={c.name}>
                      <span className="cd-thumb">
                        <SafeImg src={c.img ?? picking.img} alt="" loading="lazy" decoding="async" />
                      </span>
                      <span className="cd-choice-name">{c.name}</span>
                      <span className="cd-choice-price">
                        {picking.mrp && <s>{inr(picking.mrp)}</s>}
                        <b>{inr(picking.price)}</b>
                      </span>
                      <button type="button" onClick={() => addOffer(picking, c.name)} aria-label={`Add ${picking.name}, ${c.name}`}>
                        <Icon name="plus" size={13} /> Add
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <Coupon amount={t.total} applied={applied} setApplied={setApplied} onDone={closeSub} />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Coupon({ amount, applied, setApplied, onDone }: { amount: number; applied: AppliedCoupon | null; setApplied: (c: AppliedCoupon | null) => void; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const apply = async () => {
    const v = code.trim().toUpperCase();
    if (!v) return setMsg("Enter a code first.");
    setBusy(true);
    setMsg("");
    try {
      const res = await fetch("/api/coupons/check", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ code: v, amount }) });
      const d = (await res.json().catch(() => ({}))) as { coupon?: AppliedCoupon; error?: { message?: string } };
      if (!res.ok || !d.coupon) return setMsg(d.error?.message || "We couldn't check that code just now. Please try again.");
      setApplied(d.coupon);
      track("coupon_applied");
      onDone();
    } catch {
      setMsg("We couldn't check that code just now. Please try again.");
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="cd-coupons">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void apply();
        }}
      >
        <input value={code} onChange={(e) => setCode(e.target.value.slice(0, 24))} placeholder="Enter coupon code" aria-label="Coupon code" autoComplete="off" autoCapitalize="characters" />
        <button disabled={busy}>{busy ? "Checking…" : "Apply"}</button>
      </form>
      <p role="status">{msg}</p>
      {applied && (
        <div className="cd-coupon-on">
          <span className="cd-coupon-ic is-on">
            <Icon name="check" size={16} />
          </span>
          <span>
            <b>{applied.code}</b>
            <small>
              {applied.percent}% off, up to {inr(applied.cap)}
              {applied.min_bill > 0 ? `, on ${inr(applied.min_bill)} or more` : ""}
            </small>
          </span>
          <button type="button" onClick={() => setApplied(null)}>
            Remove
          </button>
        </div>
      )}
    </div>
  );
}
