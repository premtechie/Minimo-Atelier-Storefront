import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { isAdminCall } from "@/lib/admin-key";

// POST /api/revalidate/home: the admin calls this when the shop changes a
// product's home page picks (carousel, Trending, Best sellers). It drops the
// cached lists, so the next visit to the home page shows the change instead
// of waiting for the 10-minute refresh. Only the admin's servers can call it,
// with the shared key; a shopper's browser never has it.
export async function POST(req: NextRequest) {
  if (!isAdminCall(req.headers.get("x-storefront-key"))) {
    return Response.json({ error: "Not allowed." }, { status: 401 });
  }
  // expire 0: the next visit gets the new lists, not the old ones one more time.
  revalidateTag("popular", { expire: 0 });
  return Response.json({ revalidated: true });
}
