import "server-only";
import type { NextRequest } from "next/server";
import { META_PIXEL_ID } from "./meta-pixel";

/*
 * Meta Conversions API: this server tells Meta about each paid order, beside
 * the browser pixel (lib/meta-pixel.ts). Browsers and ad blockers drop some
 * pixel events; this copy gets through, so ads learn from every order.
 *
 * Both copies carry the same event ID ("order-{number}"), so Meta counts each
 * order once. Like the pixel, nothing personal is sent: no names, phones or
 * addresses. Only what Meta needs to match the visit to the ad click: the
 * browser's IP address and user agent, and Meta's own _fbp/_fbc cookies.
 *
 * Off until META_CAPI_TOKEN (an access token made in Events Manager →
 * dataset → Settings → Conversions API) is set, and only on the live and
 * preview sites. META_CAPI_TEST_CODE sends events to Events Manager's
 * "Test events" tab instead, for checking a setup.
 */

const GRAPH = "https://graph.facebook.com/v24.0";

export type CapiPurchase = {
  orderNumber: string;
  /** Rupees, as the order's total. */
  value: number;
  items: number;
  /** The products' SKUs, as the catalogue lists them. */
  skus: string[];
  /** The fbclid from the ad click, when the order carried one. */
  fbclid?: string | null;
};

const cookie = (req: NextRequest, name: string) => req.cookies.get(name)?.value?.slice(0, 200) || undefined;

/** Meta's own click cookie, or one made from the ad click's fbclid when the browser had none. */
export function fbcFor(fbcCookie: string | undefined, fbclid: string | null | undefined, now = Date.now()) {
  if (fbcCookie) return fbcCookie;
  const id = (fbclid ?? "").trim();
  return id ? `fb.1.${now}.${id.slice(0, 255)}` : undefined;
}

/** The request body Meta's /events endpoint takes for one purchase. */
export function purchaseBody(p: CapiPurchase, ctx: { ip?: string; ua?: string; fbp?: string; fbc?: string; url?: string; testCode?: string }, now = Date.now()) {
  const user_data: Record<string, string> = {};
  if (ctx.ip) user_data.client_ip_address = ctx.ip;
  if (ctx.ua) user_data.client_user_agent = ctx.ua.slice(0, 400);
  if (ctx.fbp) user_data.fbp = ctx.fbp;
  if (ctx.fbc) user_data.fbc = ctx.fbc;
  const skus = [...new Set(p.skus.map((s) => s.trim().toUpperCase()).filter(Boolean))];
  return {
    data: [
      {
        event_name: "Purchase",
        event_time: Math.floor(now / 1000),
        event_id: `order-${p.orderNumber}`,
        action_source: "website",
        ...(ctx.url ? { event_source_url: ctx.url } : {}),
        user_data,
        custom_data: {
          currency: "INR",
          value: Math.round(Math.max(0, p.value) * 100) / 100,
          num_items: p.items,
          order_id: p.orderNumber,
          ...(skus.length ? { content_ids: skus, content_type: "product" } : {}),
        },
      },
    ],
    ...(ctx.testCode ? { test_event_code: ctx.testCode } : {}),
  };
}

/** Sends one purchase to Meta. Never throws: ads tracking never gets in the way of an order. */
export async function sendPurchase(req: NextRequest, p: CapiPurchase) {
  const token = (process.env.META_CAPI_TOKEN || "").trim();
  if (!token || !META_PIXEL_ID) return;
  const body = purchaseBody(p, {
    ip: (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || undefined,
    ua: req.headers.get("user-agent") ?? undefined,
    fbp: cookie(req, "_fbp"),
    fbc: fbcFor(cookie(req, "_fbc"), p.fbclid),
    url: req.headers.get("referer")?.slice(0, 500) ?? undefined,
    testCode: (process.env.META_CAPI_TEST_CODE || "").trim() || undefined,
  });
  try {
    const res = await fetch(`${GRAPH}/${META_PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) console.error("[minimo] meta capi:", res.status, (await res.text().catch(() => "")).slice(0, 300));
  } catch (e) {
    console.error("[minimo] meta capi unavailable:", e instanceof Error ? e.message : e);
  }
}

type OrderLike = { number?: unknown; total?: unknown; paid_at?: unknown; lines?: unknown };

/**
 * An order from an admin reply, as the purchase to report, or null. Online
 * orders count once paid (as the pixel does); pass paid: false for orders
 * paid at pickup or on delivery, which count when placed.
 */
export function orderPurchase(order: unknown, opts: { paid: boolean; fbclid?: string | null }): CapiPurchase | null {
  if (!order || typeof order !== "object") return null;
  const o = order as OrderLike;
  if (typeof o.number !== "string" || typeof o.total !== "number" || (opts.paid && !o.paid_at)) return null;
  const lines = Array.isArray(o.lines) ? (o.lines as { sku?: unknown }[]) : [];
  return {
    orderNumber: o.number,
    value: o.total,
    // Lines, not pieces, as the pixel counts them.
    items: lines.length || 1,
    skus: lines.flatMap((l) => (typeof l.sku === "string" ? [l.sku] : [])),
    fbclid: opts.fbclid,
  };
}
