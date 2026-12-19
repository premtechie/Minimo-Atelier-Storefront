"use client";

import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";

/*
 * Vercel Web Analytics (switched on for this project in Vercel): page views
 * and visitors. The script is served from this site's own domain and reports
 * to Vercel's edge, so it adds no function calls. Query strings are trimmed
 * to the utm_* tags before a view is sent, so order links, click ids and
 * search words never reach the report.
 */
export function keepUtmOnly(e: BeforeSendEvent): BeforeSendEvent {
  try {
    const u = new URL(e.url);
    const keep = new URLSearchParams();
    u.searchParams.forEach((v, k) => {
      if (k.startsWith("utm_")) keep.set(k, v);
    });
    u.search = keep.toString();
    return { ...e, url: u.toString() };
  } catch {
    return e;
  }
}

export function WebAnalytics() {
  return <Analytics beforeSend={keepUtmOnly} />;
}
