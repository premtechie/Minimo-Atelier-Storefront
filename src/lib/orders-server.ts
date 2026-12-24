import "server-only";
import { after, NextResponse, type NextRequest } from "next/server";
import { adminFetch } from "./catalogue";

/*
 * This site's side of website orders: the shopper's browser calls these
 * routes, and only this server calls the admin, with its key. Replies are
 * never cached, and nothing but the shopper's own order passes through.
 */

const hits = new Map<string, number[]>();
/** A light per-visitor brake on placing orders, or on another action named by `bucket` (best effort, per server). */
export function tooMany(req: NextRequest, limit = 8, windowMs = 10 * 60_000, bucket = "orders") {
  const ip = `${bucket}:${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local"}`;
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < windowMs);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > limit;
}

const NO_STORE = { "cache-control": "private, no-store" };

/**
 * Passes a request to the admin and its answer back to the browser.
 * onOk, when given, runs after the answer is sent, with the admin's reply.
 */
export async function relay(path: string, body: unknown, onOk?: (data: Record<string, unknown>) => Promise<void> | void) {
  try {
    const res = await adminFetch(path, {
      method: "POST",
      cache: "no-store",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify(body),
    });
    // A 204 (a saved WhatsApp tap or visit) has no body, and a JSON response can't carry that status.
    if (res.status === 204) return new NextResponse(null, { status: 204, headers: NO_STORE });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = (data as { error?: { code?: string; message?: string } }).error;
      // The admin's own wording is written for shoppers; anything else gets a plain line.
      const known = res.status === 409 || res.status === 422 || res.status === 404 || res.status === 401 || res.status === 403;
      return NextResponse.json(
        { error: { code: err?.code ?? "unavailable", message: known && err?.message ? err.message : "We couldn't reach the shop just now. Please try again in a minute." } },
        { status: known ? res.status : 503, headers: NO_STORE },
      );
    }
    if (onOk) after(async () => {
      try {
        await onOk(data as Record<string, unknown>);
      } catch (e) {
        console.error("[minimo] after order:", e instanceof Error ? e.message : e);
      }
    });
    return NextResponse.json(data, { status: res.status, headers: NO_STORE });
  } catch (e) {
    console.error("[minimo] orders unavailable:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: { code: "unavailable", message: "We couldn't reach the shop just now. Please try again in a minute." } }, { status: 503, headers: NO_STORE });
  }
}

export async function readBody(req: NextRequest) {
  try {
    const text = await req.text();
    if (text.length > 64_000) return null;
    const v = JSON.parse(text);
    return v && typeof v === "object" ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const bad = (message = "Something in this request isn't right.") => NextResponse.json({ error: { code: "bad_request", message } }, { status: 400, headers: NO_STORE });

const SOURCE_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid", "landing", "at"] as const;

/** The ad click the browser sent with an order (lib/attribution.ts), trimmed to known text fields, or undefined. */
export function adSource(raw: unknown): Record<string, string> | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const out: Record<string, string> = {};
  for (const k of SOURCE_KEYS) {
    const v = (raw as Record<string, unknown>)[k];
    if (typeof v === "string" && v.trim()) out[k] = v.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, k === "fbclid" || k === "gclid" ? 255 : 120);
  }
  return Object.keys(out).length ? out : undefined;
}
