import { NextResponse, type NextRequest } from "next/server";
import { readBody, relay, tooMany } from "@/lib/orders-server";

// POST /api/wa-enquiry → records one tap on a WhatsApp button (ref, button,
// page, source and the product, pack or collection on screen) in the admin,
// so the shop can see which products enquiries come from. Sent with
// navigator.sendBeacon only when a shopper taps WhatsApp, never on a page
// view. The admin checks and trims every field again.
export async function POST(req: NextRequest) {
  if (tooMany(req, 20, 10 * 60_000, "wa")) return new NextResponse(null, { status: 429 });
  const b = await readBody(req);
  if (!b) return new NextResponse(null, { status: 400 });
  return relay("/enquiries", b);
}
