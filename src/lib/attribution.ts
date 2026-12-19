/*
 * Where a buyer came from, kept with their order so the shop's "paid order"
 * alert can say whether it came from a Meta (Facebook / Instagram) ad.
 *
 * When a visitor lands from a tagged link (utm_* tags, Meta's fbclid or
 * Google's gclid), that click is saved in this browser for 30 days, the
 * newest tagged click winning. A plain visit later never wipes it, so a buyer
 * who clicks an ad today and comes back tomorrow to pay is still credited to
 * the ad. If the click itself wasn't saved, the _fbc cookie Meta's pixel
 * keeps for an ad click stands in for fbclid.
 *
 * Nothing personal is stored: only the link's tags and the landing page.
 */

const KEY = "minimo-ad-click-v1";
const DAYS = 30;
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

export type AdSource = {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  fbclid?: string;
  gclid?: string;
  /** Path the tagged link opened, e.g. /product/KC-12. */
  landing?: string;
  /** When the tagged link was opened (ISO). */
  at?: string;
};

const clip = (v: string | null | undefined, max = 100) => (v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

/** The tagged click in a landing URL's query string, or null when it carries no tags. */
export function clickFrom(search: string, path: string, now = new Date()): AdSource | null {
  const p = new URLSearchParams(search);
  const s: AdSource = {};
  for (const k of UTM) {
    const v = clip(p.get(k));
    if (v) s[k] = v;
  }
  const fb = clip(p.get("fbclid"), 255);
  if (fb) s.fbclid = fb;
  const g = clip(p.get("gclid"), 255);
  if (g) s.gclid = g;
  if (!Object.keys(s).length) return null;
  return { ...s, landing: clip(path, 120) || "/", at: now.toISOString() };
}

/** fbclid from Meta's _fbc cookie ("fb.1.<time>.<fbclid>"), or "". */
export function fbclidFromCookie(cookie: string): string {
  const m = /(?:^|;\s*)_fbc=([^;]+)/.exec(cookie);
  if (!m) return "";
  let v = m[1];
  try {
    v = decodeURIComponent(v);
  } catch {
    /* keep it raw */
  }
  const parts = v.split(".");
  return parts.length >= 4 ? clip(parts.slice(3).join("."), 255) : "";
}

/** Saves this page's tagged click, if it has one. Called once per visit. */
export function noteAdClick(search = location.search, path = location.pathname) {
  const c = clickFrom(search, path);
  if (!c) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(c));
  } catch {
    /* private mode: the _fbc cookie still covers Meta ads */
  }
}

/** The saved click if it is under 30 days old. */
export function freshClick(raw: string | null, now = new Date()): AdSource | null {
  if (!raw) return null;
  try {
    const c = JSON.parse(raw) as AdSource;
    if (!c || typeof c !== "object" || !c.at) return null;
    const age = now.getTime() - new Date(c.at).getTime();
    return age >= 0 && age < DAYS * 86_400_000 ? c : null;
  } catch {
    return null;
  }
}

/** What to send with an order: the saved ad click, else the _fbc cookie's fbclid, else nothing. */
export function orderSource(): AdSource | undefined {
  try {
    const c = freshClick(localStorage.getItem(KEY));
    if (c) return c;
  } catch {
    /* fall through to the cookie */
  }
  try {
    const fb = fbclidFromCookie(document.cookie);
    if (fb) return { fbclid: fb };
  } catch {
    /* no cookies */
  }
  return undefined;
}
