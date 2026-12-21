"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { noteAdClick } from "@/lib/attribution";
import { noteHoldMode } from "@/lib/pin-page";
import { flushJourney, nameThisPage, noteStep } from "@/lib/journey";
import { metaPageView, metaSearch, metaViewContent } from "@/lib/meta-pixel";
import { isShopChat, isWhatsApp, keepRecording, landingSource, newRef, pageLabel, SITE_ENV, slug, track, withFooter, type SeenItem, type WaContext } from "@/lib/analytics";

const KEY = "minimo-visit-v1";
type Visit = { source: string; landing: string; ref: string };

/** This visit's source and WhatsApp ref, worked out once on the first page and kept for the tab. */
export function visit(): Visit {
  let v: Visit | null = null;
  try {
    v = JSON.parse(sessionStorage.getItem(KEY) || "null") as Visit | null;
  } catch {
    v = null;
  }
  if (v?.ref && v.source) return v;
  v = {
    source: landingSource(location.search, document.referrer, location.hostname),
    landing: pageLabel(location.pathname),
    ref: newRef(),
  };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* private mode: a new ref per page is fine */
  }
  return v;
}

/* What this visit has looked at, so a chat started from the menu or the home page still names the products. */
const SEEN = "minimo-seen-v1";
type Seen = { path: string; item?: SeenItem; collection?: string };

function seenList(): Seen[] {
  try {
    const l = JSON.parse(sessionStorage.getItem(SEEN) || "[]");
    return Array.isArray(l) ? (l as Seen[]) : [];
  } catch {
    return [];
  }
}

/** Notes the product, pack or collection on this page (newest first, a short list kept for the tab). */
export function noteSeen(s: Omit<Seen, "path">) {
  try {
    const path = location.pathname;
    const same = (x: Seen) => (s.item ? x.item?.kind === s.item.kind && x.item.code === s.item.code : x.path === path);
    const list = [{ ...s, path }, ...seenList().filter((x) => !same(x))].slice(0, 8);
    sessionStorage.setItem(SEEN, JSON.stringify(list));
    if (s.item) nameThisPage(`${s.item.name}${s.item.detail ? ` (${s.item.detail})` : ""} · ${s.item.code}`);
  } catch {
    /* private mode: the chat still says which page */
  }
}

/** The product or collection on this page, and up to three other products looked at before it. */
export function seenContext(path: string): Pick<WaContext, "item" | "collection" | "recent"> {
  const list = seenList();
  const here = list.find((x) => x.path === path);
  const recent = list
    .filter((x) => x.item && x !== here)
    .map((x) => x.item!)
    .slice(0, 3);
  return { item: here?.item, collection: here?.collection, recent };
}

/** What to call a WhatsApp button: its data-wa-source, else its label or text. */
function buttonName(a: HTMLAnchorElement | null, fallback = "WhatsApp link") {
  const named = a?.dataset.waSource || a?.getAttribute("aria-label") || a?.textContent || "";
  return named.replace(/\s+/g, " ").trim().slice(0, 50) || fallback;
}

/** Saves the tap in the admin's WhatsApp enquiries list. Fire-and-forget: a beacon survives the page going to WhatsApp. */
function logEnquiry(c: WaContext) {
  try {
    const short = (i: SeenItem) => ({ kind: i.kind, code: i.code, name: i.name, detail: i.detail });
    const body = JSON.stringify({ ref: c.ref, button: c.button, page: c.page, source: c.source, path: location.pathname, item: c.item ? short(c.item) : null, collection: c.collection ?? null, recent: (c.recent ?? []).map(short) });
    navigator.sendBeacon?.("/api/wa-enquiry", new Blob([body], { type: "application/json" }));
  } catch {
    /* never in the way of the chat */
  }
}

/** Records a WhatsApp tap and returns the link with "where from" lines added (for shop chats). */
export function waTap(href: string, button: string): string {
  const v = visit();
  const ctx: WaContext = { button, page: pageLabel(location.pathname), source: v.source, ref: v.ref, ...seenContext(location.pathname) };
  if (!isShopChat(href)) {
    track("whatsapp_share", { wa_share_from: ctx.page });
    return href;
  }
  const about = ctx.item ?? ctx.recent?.[0];
  track("whatsapp_click", { wa_ref: v.ref, wa_button: button, wa_page: ctx.page, wa_product: about ? `${about.code} ${about.name}` : "", wa_collection: ctx.collection ?? "" });
  track(`whatsapp_${slug(button)}`);
  keepRecording("whatsapp_click");
  logEnquiry(ctx);
  return withFooter(href, ctx);
}

/** Opens a chat with the shop from code (forms), with the same tracking as a link. */
export function openWhatsApp(href: string, button: string) {
  window.open(waTap(href, button), "_blank", "noopener");
}

/**
 * Site-wide tracking, mounted once in the layout:
 * - tags each session with how it arrived (Google, Instagram, Direct…) and its WhatsApp ref;
 * - names the page type on every navigation (product_view, cart_view…);
 * - catches every tap on a WhatsApp link, anywhere, and adds where it came from to the message.
 */
export function SiteTracking() {
  const path = usePathname();

  useEffect(() => {
    const v = visit();
    // A tagged ad click is kept with the browser, so the order can say it came from the ad.
    noteAdClick();
    // Preview only: keeps a ?kb= checkout comparison choice for the tab.
    noteHoldMode();
    // Clarity's script may still be loading: its stub queues these until it is ready.
    track("visit", { traffic_source: v.source, landing_page: v.landing, wa_ref: v.ref, site_env: SITE_ENV || "unknown" });

    const onTap = (e: MouseEvent) => {
      if (e.type === "click" && e.button !== 0) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || !isWhatsApp(a.href)) return;
      // Set before the browser follows the link, so the new tab opens with the message.
      a.href = waTap(a.href, buttonName(a));
    };
    document.addEventListener("click", onTap, true);
    document.addEventListener("auxclick", onTap, true);
    // The journey goes in one beacon when the tab is hidden or closed (lib/journey.ts).
    const flush = () => flushJourney(visit());
    const onHide = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("click", onTap, true);
      document.removeEventListener("auxclick", onTap, true);
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", flush);
    };
  }, []);

  useEffect(() => {
    noteStep("page", pageLabel(path));
    const [, a = "", b = ""] = path.split("/");
    const views: Record<string, string> = {
      "": "home_view",
      product: "product_view",
      packs: "pack_view",
      shop: "category_view",
      cart: "cart_view",
      build: "studio_view",
      wishlist: "wishlist_view",
      orders: b ? "order_view" : "orders_view",
      account: "account_view",
      "bulk-orders": "bulk_orders_view",
      "visit-our-store": "store_visit_view",
      "for-her": "for_her_view",
      "for-him": "for_him_view",
      jewellery: "jewellery_view",
      "return-gift-ideas": "ideas_view",
      "how-we-check-prices": "price_method_view",
    };
    const name = views[a];
    if (name) track(name, a === "product" || a === "packs" || a === "shop" ? { [`viewed_${a}`]: decodeURIComponent(b) } : undefined);
    metaPageView();
    // A product's ID is its SKU in capitals, as in Meta's catalogue (meta-catalogue.csv) and AddToCart.
    if (b && (a === "product" || a === "packs")) metaViewContent(a === "packs" ? decodeURIComponent(b) : decodeURIComponent(b).toUpperCase(), a === "packs" ? "pack" : "product");
    if (a === "search") {
      const q = new URLSearchParams(location.search).get("q")?.trim();
      if (q) {
        track("search", { search_term: q.slice(0, 40) });
        metaSearch(q);
      }
    }
  }, [path]);

  return null;
}
