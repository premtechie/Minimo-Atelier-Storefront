"use client";

import type { Order, SavedOrder } from "./orders";
import { saveOrders, savedOrders } from "./orders";
import { orderSource } from "./attribution";
import { holdForCheckout } from "./pin-page";

/*
 * Paying for an order online through Razorpay Checkout (UPI, cards,
 * netbanking, wallets). The order is placed first, exactly as before, then
 * this opens Razorpay's own payment window for it. The amount and the
 * Razorpay order come from the shop's admin, never from this page, and the
 * admin checks the payment with Razorpay before the order shows as paid.
 *
 * NEXT_PUBLIC_ONLINE_PAYMENTS=1 switches it on for a deployment (preview
 * first). Without it, checkout stays "pay by UPI link once we confirm".
 */

export const ONLINE_PAY = process.env.NEXT_PUBLIC_ONLINE_PAYMENTS === "1";


const CHECKOUT_JS = "https://checkout.razorpay.com/v1/checkout.js";

export type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpInstance = { open: () => void; on: (ev: string, fn: (r: unknown) => void) => void };
type RzpCtor = new (opts: Record<string, unknown>) => RzpInstance;

let loading: Promise<RzpCtor> | null = null;
function loadCheckout(): Promise<RzpCtor> {
  const w = window as unknown as { Razorpay?: RzpCtor };
  if (w.Razorpay) return Promise.resolve(w.Razorpay);
  loading ??= new Promise<RzpCtor>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = CHECKOUT_JS;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay didn't load.")));
    s.onerror = () => {
      loading = null;
      reject(new Error("We couldn't open the payment window. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return loading;
}

export type PayResult =
  | { state: "paid"; order: Order }
  | { state: "closed" }
  | { state: "off" }
  | { state: "error"; message: string; charged?: true };

const post = async (url: string, body: unknown) => {
  const res = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown> & { error?: { code?: string; message?: string } };
  return { res, data };
};

/** Keeps the phone's copy of the order up to date after paying. */
function remember(number: string, order: Order) {
  saveOrders(savedOrders().map((x) => (x.number === number ? { ...x, order } : x)));
}

/**
 * Opens Razorpay Checkout for a saved order and settles when the shopper
 * pays. Resolves "closed" if they close the window without paying; checkout
 * then withdraws the order (see dropUnpaid), so an order exists only once paid.
 */
export async function payOrder(s: Pick<SavedOrder, "number" | "token">): Promise<PayResult> {
  const start = await post("/api/orders/pay", { number: s.number, token: s.token });
  if (start.data.error?.code === "payments_off") return { state: "off" };
  if (start.data.error?.code === "already_paid") return { state: "error", message: "This order is already paid." };
  const pay = start.data.pay as { key_id: string; order_id: string; amount: number; currency: string; number: string; phone: string | null } | undefined;
  if (!start.res.ok || !pay) return { state: "error", message: start.data.error?.message || "We couldn't start the payment. Please try again." };

  let Razorpay: RzpCtor;
  try {
    Razorpay = await loadCheckout();
  } catch (e) {
    return { state: "error", message: e instanceof Error ? e.message : "Please try again." };
  }

  return new Promise<PayResult>((done) => {
    let settled = false;
    // Keeps the payment form above the phone keyboard (see pin-page.ts).
    let release = () => {};
    const resolve = (r: PayResult) => {
      release();
      done(r);
    };
    const rzp = new Razorpay({
      key: pay.key_id,
      amount: pay.amount,
      currency: pay.currency,
      order_id: pay.order_id,
      name: "Minimo Atelier",
      description: `Order ${pay.number}`,
      image: `${window.location.origin}/icon.png`,
      prefill: pay.phone ? { contact: `+91${pay.phone}` } : {},
      notes: { order: pay.number },
      theme: { color: "#65412F" },
      // Razorpay shows its own retry when a payment fails; closing it leaves the order awaiting payment.
      retry: { enabled: true, max_count: 3 },
      modal: {
        confirm_close: true,
        ondismiss: () => {
          if (!settled) resolve({ state: "closed" });
        },
      },
      handler: async (r: RzpResponse) => {
        settled = true;
        release();
        const v = await post("/api/orders/pay/verify", { number: s.number, token: s.token, ...r });
        const order = v.data.order as Order | undefined;
        if (order) remember(s.number, order);
        if (v.res.ok && order?.paid_at) resolve({ state: "paid", order });
        // Razorpay took the payment; only our check of it failed, so the order must stay.
        else resolve({ state: "error", charged: true, message: v.data.error?.message || "We're confirming your payment. Your order page will show it as paid shortly." });
      },
    });
    release = holdForCheckout();
    rzp.open();
  });
}

/*
 * Razorpay Magic Checkout. One sheet, drawn by Razorpay, takes the shopper's
 * mobile number and OTP, their address (saved with Razorpay or new), the
 * delivery choice and a coupon, then the payment. The delivery choices and
 * coupon checks come from the shop's admin through Razorpay's callbacks, and
 * the order itself is only made in the admin once the payment is in.
 *
 * NEXT_PUBLIC_MAGIC_CHECKOUT=1 switches it on, once Razorpay has enabled
 * Magic Checkout for the account. Without it, or if the admin says it is off,
 * the cart's own two-step checkout runs as before.
 */
export const MAGIC_PAY = ONLINE_PAY && process.env.NEXT_PUBLIC_MAGIC_CHECKOUT === "1";

const MAGIC_JS = "https://checkout.razorpay.com/v1/magic-checkout.js";
let loadingMagic: Promise<RzpCtor> | null = null;
function loadMagic(): Promise<RzpCtor> {
  const w = window as unknown as { Razorpay?: RzpCtor };
  const tagged = document.querySelector(`script[src="${MAGIC_JS}"]`);
  if (w.Razorpay && tagged) return Promise.resolve(w.Razorpay);
  loadingMagic ??= new Promise<RzpCtor>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = MAGIC_JS;
    s.async = true;
    s.onload = () => (w.Razorpay ? resolve(w.Razorpay) : reject(new Error("Razorpay didn't load.")));
    s.onerror = () => {
      loadingMagic = null;
      reject(new Error("We couldn't open the payment window. Check your connection and try again."));
    };
    document.head.appendChild(s);
  });
  return loadingMagic;
}

export type MagicLine = { name: string; qty: number; parts: { sku: string; qty: number }[]; note?: string; detail?: string; bulk: boolean; image?: string | null };

export type MagicResult =
  | { state: "paid"; order: Order }
  | { state: "redirected" }
  | { state: "refunded"; message: string }
  | { state: "closed" }
  | { state: "off" }
  | { state: "sign_in" }
  | { state: "error"; message: string; opened: boolean };

/**
 * Opens Magic Checkout for the cart. Resolves "off" when the shop hasn't
 * switched it on (the caller then uses its own checkout), "closed" if the
 * shopper closes the sheet without paying (nothing is ordered or charged).
 */
/** What we already know about a signed-in shopper, so Razorpay doesn't ask for it again. */
export type MagicPrefill = { phone?: string; name?: string; email?: string | null };

export async function payMagic(input: { token: string; lines: MagicLine[]; gift_note?: string; prefill?: MagicPrefill; coupon?: string }): Promise<MagicResult> {
  const lines = input.lines.map((l) => ({ ...l, image: l.image ? new URL(l.image, window.location.origin).href : undefined }));
  const start = await post("/api/checkout/magic", { token: input.token, lines, gift_note: input.gift_note, source: orderSource() });
  const code = start.data.error?.code;
  if (code === "magic_off" || code === "payments_off") return { state: "off" };
  if (code === "sign_in_required") return { state: "sign_in" };
  const pay = start.data.pay as { key_id: string; order_id: string; amount: number; currency: string } | undefined;
  if (!start.res.ok || !pay) return { state: "error", message: start.data.error?.message || "We couldn't start the payment. Please try again.", opened: false };

  if (fullPageCheckout()) {
    openHostedMagic(pay, input.token, input.prefill, input.coupon);
    return { state: "redirected" };
  }

  let Razorpay: RzpCtor;
  try {
    Razorpay = await loadMagic();
  } catch (e) {
    return { state: "error", message: e instanceof Error ? e.message : "Please try again.", opened: false };
  }

  return new Promise<MagicResult>((resolve) => {
    let settled = false;
    // Keeps the sheet's number box above the phone keyboard (see pin-page.ts).
    let unpin = () => {};
    const done = (r: MagicResult) => {
      unpin();
      resolve(r);
    };
    const rzp = new Razorpay({
      key: pay.key_id,
      amount: pay.amount,
      currency: pay.currency,
      order_id: pay.order_id,
      one_click_checkout: true,
      show_coupons: true,
      // Their number (verified by our sign-in) goes straight in: Razorpay
      // looks up the addresses saved against it and lists them to pick from.
      // A coupon applied in our cart panel is applied again by Razorpay, which asks the admin.
      prefill: {
        ...(input.prefill?.phone
          ? { contact: `+91${input.prefill.phone}`, ...(input.prefill.name ? { name: input.prefill.name } : {}), ...(input.prefill.email ? { email: input.prefill.email } : {}) }
          : {}),
        ...(input.coupon ? { coupon_code: input.coupon } : {}),
      },
      name: "Minimo Atelier",
      image: `${window.location.origin}/icon.png`,
      theme: { color: "#65412F" },
      modal: {
        confirm_close: true,
        ondismiss: () => {
          if (!settled) done({ state: "closed" });
        },
      },
      handler: async (r: RzpResponse) => {
        settled = true;
        unpin();
        const v = await post("/api/checkout/magic/verify", { token: input.token, ...r });
        const order = v.data.order as Order | undefined;
        if (v.data.outcome === "refunded")
          done({ state: "refunded", message: "We couldn't make your order (a piece may have just sold out), so your payment is on its way back to you. Nothing is owed." });
        else if (v.res.ok && order) done({ state: "paid", order });
        else done({ state: "error", message: v.data.error?.message || "We're confirming your payment. It will show under your orders shortly.", opened: true });
      },
    });
    unpin = holdForCheckout();
    rzp.open();
  });
}

/*
 * Full-page Magic Checkout. On a phone, Razorpay's sheet sits in a pop-up
 * window over our page, and phone browsers (iPhone above all, and the
 * Instagram and Facebook in-app browsers) open the keyboard over that window
 * and hide its mobile-number box. So on phones we send the shopper to
 * Razorpay's own full page instead (api.razorpay.com, the same Magic
 * Checkout), where the page scrolls normally and the box stays above the
 * keyboard. Razorpay then posts the result to /api/checkout/magic/return,
 * which sends the shopper back to the cart to finish (see finishMagic).
 */
const HOSTED = "https://api.razorpay.com/v1/checkout/hosted";
const PENDING = "minimo-magic-pending";

/** Phones and tablets get the full page; computers keep the pop-up. */
export function fullPageCheckout(win: Pick<Window, "matchMedia"> = window): boolean {
  return !!win.matchMedia?.("(max-width: 767px), (pointer: coarse)").matches;
}

/** The form fields Razorpay's full page takes: our checkout options under checkout[...], where to come back under url[...]. */
export function hostedFields(
  pay: { key_id: string; order_id: string; amount: number; currency: string },
  origin: string,
  referer: string,
  prefill?: MagicPrefill,
  coupon?: string,
): [string, string][] {
  const f: [string, string][] = [
    ["checkout[key]", pay.key_id],
    ["checkout[order_id]", pay.order_id],
    ["checkout[amount]", String(pay.amount)],
    ["checkout[currency]", pay.currency],
    ["checkout[one_click_checkout]", "true"],
    ["checkout[show_coupons]", "true"],
    ["checkout[name]", "Minimo Atelier"],
    ["checkout[image]", `${origin}/icon.png`],
    ["checkout[theme][color]", "#65412F"],
    ["checkout[__referer]", referer],
    ["url[callback]", `${origin}/api/checkout/magic/return`],
    ["url[cancel]", `${origin}/cart`],
  ];
  if (prefill?.phone) f.push(["checkout[prefill][contact]", `+91${prefill.phone}`]);
  if (prefill?.phone && prefill.name) f.push(["checkout[prefill][name]", prefill.name]);
  if (prefill?.phone && prefill.email) f.push(["checkout[prefill][email]", prefill.email]);
  if (coupon) f.push(["checkout[prefill][coupon_code]", coupon]);
  return f;
}

function openHostedMagic(pay: { key_id: string; order_id: string; amount: number; currency: string }, token: string, prefill?: MagicPrefill, coupon?: string) {
  try {
    localStorage.setItem(PENDING, JSON.stringify({ token, order_id: pay.order_id, at: Date.now() }));
  } catch {
    /* private mode: the payment still settles through the shop's webhook */
  }
  const form = document.createElement("form");
  form.method = "POST";
  form.action = `${HOSTED}?checkout[is_magic]=1`;
  for (const [name, value] of hostedFields(pay, window.location.origin, window.location.href, prefill, coupon)) {
    const i = document.createElement("input");
    i.type = "hidden";
    i.name = name;
    i.value = value;
    form.appendChild(i);
  }
  document.body.appendChild(form);
  form.submit();
}

/** What Razorpay's full page sent back, read once from the cart's address (#rzp=...), and the checkout it belongs to. */
export type MagicReturn = { token: string; outcome: "paid"; payment: RzpResponse } | { token: string | null; outcome: "failed" };

export function readMagicReturn(hash: string, store: Pick<Storage, "getItem" | "removeItem"> | null = safeLocal()): MagicReturn | null {
  const m = /(?:^#|&)rzp=([^&]*)/.exec(hash);
  if (!m) return null;
  let token: string | null = null;
  try {
    const p = JSON.parse(store?.getItem(PENDING) || "null") as { token?: string } | null;
    token = p?.token ?? null;
  } catch {
    token = null;
  }
  let v: unknown = null;
  try {
    v = JSON.parse(decodeURIComponent(m[1]));
  } catch {
    v = m[1];
  }
  const r = v as Partial<RzpResponse> | null;
  if (token && r && typeof r === "object" && r.razorpay_payment_id && r.razorpay_order_id && r.razorpay_signature) {
    store?.removeItem(PENDING);
    return { token, outcome: "paid", payment: { razorpay_payment_id: r.razorpay_payment_id, razorpay_order_id: r.razorpay_order_id, razorpay_signature: r.razorpay_signature } };
  }
  return { token, outcome: "failed" };
}

function safeLocal(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** Finishes a full-page Magic payment the way the pop-up's handler does. */
export async function finishMagic(token: string, r: RzpResponse): Promise<MagicResult> {
  const v = await post("/api/checkout/magic/verify", { token, ...r });
  const order = v.data.order as Order | undefined;
  if (v.data.outcome === "refunded")
    return { state: "refunded", message: "We couldn't make your order (a piece may have just sold out), so your payment is on its way back to you. Nothing is owed." };
  if (v.res.ok && order) return { state: "paid", order };
  return { state: "error", message: v.data.error?.message || "We're confirming your payment. It will show under your orders shortly.", opened: true };
}

/**
 * Withdraws an order whose payment was not completed, so nothing is left
 * "awaiting payment". The admin only cancels an unpaid order, and refunds a
 * payment that lands after it was cancelled. Resolves true when it is gone.
 */
export async function dropUnpaid(s: Pick<SavedOrder, "number" | "token">): Promise<boolean> {
  try {
    const { res } = await post("/api/orders/cancel", { number: s.number, token: s.token });
    if (!res.ok) return false;
    saveOrders(savedOrders().filter((x) => x.number !== s.number));
    return true;
  } catch {
    return false;
  }
}
