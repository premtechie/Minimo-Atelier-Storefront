/*
 * The visitor journey: every page a shopper opens and every step they take
 * (add to cart, wishlist, search, checkout, WhatsApp…), kept in this tab's
 * sessionStorage and sent to the admin in one small beacon when the tab is
 * hidden or closed, not on every click. The admin keeps one row per visit
 * (the MA- ref, which Clarity also has as the wa_ref tag) and emails an
 * hourly summary of who came and what they did.
 *
 * Cost: one request per time the tab is hidden with something new to send,
 * usually one or two per visit. Nothing typed, no phone, address or name is
 * ever recorded: only page addresses, product names and the step names that
 * already go to Clarity.
 */

export type JourneyEvent = {
  /** When, in ms since 1970. */
  t: number;
  /** "page" for a page opened, else the step's name (add_to_cart, search…). */
  k: string;
  /** Page address (no query string). */
  p: string;
  /** What it was about: the page's name, the product added, the search words. */
  l?: string;
};

const PENDING = "minimo-journey-v1";
const SENT = "minimo-journey-sent-v1";
/** At most this many steps per visit are sent; a bot or a stuck page can't flood the admin. */
export const MAX_EVENTS = 150;

/** Steps that would only repeat a page view or say nothing about the shopper. */
const SKIP = /^(visit|.*_view|compare_chip_seen|whatsapp_(?!click$|share$).*)$/;

export const clipText = (v: string, max = 80) => v.replace(/\s+/g, " ").trim().slice(0, max);

function read(key: string): JourneyEvent[] {
  try {
    const l = JSON.parse(sessionStorage.getItem(key) || "[]");
    return Array.isArray(l) ? (l as JourneyEvent[]) : [];
  } catch {
    return [];
  }
}

function count(): number {
  try {
    return Number(sessionStorage.getItem(SENT) || 0) || 0;
  } catch {
    return 0;
  }
}

function write(list: JourneyEvent[]) {
  try {
    sessionStorage.setItem(PENDING, JSON.stringify(list));
  } catch {
    /* private mode: nothing kept */
  }
}

/** Should this Clarity step also go in the journey? */
export const journeyWorthy = (event: string) => !SKIP.test(event);

/** Adds one step. Never throws. */
export function noteStep(k: string, l?: string, now = Date.now()) {
  try {
    if (typeof window === "undefined") return;
    const list = read(PENDING);
    if (list.length + count() >= MAX_EVENTS) return;
    const p = location.pathname.slice(0, 200);
    const last = list[list.length - 1];
    // React effects can run twice (dev, or a quick re-render): one page view is enough.
    if (k === "page" && last?.k === "page" && last.p === p && now - last.t < 2000) return;
    // On a link inside the site the product page names itself before the page view is noted: make that the page view.
    if (k === "page" && last?.k === "product_named" && last.p === p && now - last.t < 2000) {
      last.k = "page";
      write(list);
      return;
    }
    list.push(l ? { t: now, k, p, l: clipText(l) } : { t: now, k, p });
    write(list);
  } catch {
    /* never in the way of shopping */
  }
}

/** Names the product or pack on this page ("Unicorn Bottle · BOT-012") once the page knows it. */
export function nameThisPage(name: string) {
  try {
    const list = read(PENDING);
    const p = location.pathname.slice(0, 200);
    const last = [...list].reverse().find((e) => e.k === "page");
    if (last && last.p === p) {
      last.l = clipText(name);
      write(list);
    } else noteStep("product_named", name);
  } catch {
    /* never in the way */
  }
}

export type JourneyVisit = { ref: string; source: string; landing: string };

/** The beacon body: this visit and the steps not yet sent. */
export function journeyBody(v: JourneyVisit, events: JourneyEvent[], screen = "") {
  return { ref: v.ref, source: v.source, landing: v.landing, screen, events };
}

/** Sends the steps not yet sent, in one beacon. Called when the tab is hidden or closed. */
export function flushJourney(v: JourneyVisit) {
  try {
    const list = read(PENDING);
    if (!list.length || !navigator.sendBeacon) return;
    const screen = `${window.screen?.width ?? 0}x${window.screen?.height ?? 0}`;
    const ok = navigator.sendBeacon("/api/journey", new Blob([JSON.stringify(journeyBody(v, list, screen))], { type: "application/json" }));
    if (ok) {
      sessionStorage.setItem(SENT, String(count() + list.length));
      write([]);
    }
  } catch {
    /* never in the way */
  }
}
