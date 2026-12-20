import { NextResponse, type NextRequest } from "next/server";
import { readBody, relay, tooMany } from "@/lib/orders-server";

// POST /api/journey → one visit's pages and steps (lib/journey.ts), sent with
// navigator.sendBeacon when the shopper's tab is hidden or closed, never per
// click. Passed to the admin with the visitor's city and browser, which the
// admin trims again and keeps for the hourly visitor report.
export async function POST(req: NextRequest) {
  if (tooMany(req, 30, 10 * 60_000, "journey")) return new NextResponse(null, { status: 429 });
  const b = await readBody(req);
  if (!b) return new NextResponse(null, { status: 400 });
  const h = req.headers;
  const city = [h.get("x-vercel-ip-city"), h.get("x-vercel-ip-country-region"), h.get("x-vercel-ip-country")]
    .map((v) => (v ? decodeURIComponent(v) : ""))
    .filter(Boolean)
    .join(", ");
  const res = await relay("/visits", { ...b, city, ua: (h.get("user-agent") ?? "").slice(0, 300) });
  // The beacon reads nothing back.
  return new NextResponse(null, { status: res.ok ? 204 : res.status });
}
