/*
 * Meta Pixel (Facebook and Instagram ads): page views, product views, searches,
 * add to cart, checkout and purchases, so ads can be measured and optimised for
 * sales. It runs only on the live site and the preview site (Vercel tells us
 * which), never in local runs or tests. The ID is the "Minimo Atelier Website"
 * dataset in Events Manager; NEXT_PUBLIC_META_PIXEL_ID overrides it.
 *
 * Nothing personal is sent: no names, phones or addresses, only what was
 * viewed or bought and its value in rupees.
 */
import { SITE_ENV } from "./analytics";

type Fbq = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void;
  queue: unknown[][];
  push: Fbq;
  loaded: boolean;
  version: string;
};

declare global {
  interface Window {
    fbq?: Fbq;
    _fbq?: Fbq;
  }
}

const DEFAULT_ID = "2159416854964692";
const RAW = (process.env.NEXT_PUBLIC_META_PIXEL_ID || DEFAULT_ID).trim();

/** The pixel ID when the pixel should run here, or "" when it is off. */
export function pixelId(raw: string = RAW, env: string = SITE_ENV): string {
  if (!/^\d{10,20}$/.test(raw)) return "";
  return env === "production" || env === "preview" ? raw : "";
}

export const META_PIXEL_ID = pixelId();

let started = false;

/**
 * Meta's own queue stub (the same one its snippet makes), so events sent
 * before fbevents.js has loaded are kept, not lost. The loader in
 * components/meta-pixel.tsx only adds the script.
 */
function fbq(): Fbq | null {
  if (typeof window === "undefined" || !META_PIXEL_ID) return null;
  if (!window.fbq) {
    const f = function (...args: unknown[]) {
      if (f.callMethod) f.callMethod(...args);
      else f.queue.push(args);
    } as Fbq;
    f.queue = [];
    f.push = f;
    f.loaded = true;
    f.version = "2.0";
    window.fbq = f;
    if (!window._fbq) window._fbq = f;
  }
  if (!started) {
    started = true;
    window.fbq("init", META_PIXEL_ID);
  }
  return window.fbq;
}

const rupees = (n: number) => Math.round(Math.max(0, n) * 100) / 100;

function send(event: string, data?: Record<string, unknown>, eventID?: string) {
  try {
    const f = fbq();
    if (!f) return;
    if (eventID) f("track", event, data ?? {}, { eventID });
    else if (data) f("track", event, data);
    else f("track", event);
  } catch {
    // Ads tracking never gets in the way of shopping.
  }
}

/** Every page, including the first. */
export const metaPageView = () => send("PageView");

/** A product or pack page. */
export const metaViewContent = (id: string, type: "product" | "pack") =>
  send("ViewContent", { content_ids: [id], content_type: "product", content_category: type });

export const metaSearch = (q: string) => send("Search", { search_string: q.slice(0, 80) });

export const metaAddToCart = (name: string, value: number, id?: string) =>
  send("AddToCart", { content_name: name.slice(0, 80), ...(id ? { content_ids: [id], content_type: "product" } : {}), value: rupees(value), currency: "INR" });

export const metaInitiateCheckout = (value: number, items: number) =>
  send("InitiateCheckout", { value: rupees(value), currency: "INR", num_items: items });

/** Once per order: the order number is the event ID, so a repeat is dropped by Meta. */
export const metaPurchase = (orderNumber: string, value: number, items: number) =>
  send("Purchase", { value: rupees(value), currency: "INR", num_items: items, order_id: orderNumber }, `order-${orderNumber}`);
