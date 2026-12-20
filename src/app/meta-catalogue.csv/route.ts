import { getStore } from "@/lib/catalogue";
import { feedCsv } from "@/lib/meta-feed";
import { SITE_URL } from "@/lib/whatsapp";

// GET /meta-catalogue.csv → every product, for Meta's catalogue (lib/meta-feed.ts).
// Meta fetches it on a schedule; an hour-old copy is fine.
export const revalidate = 3600;

export async function GET() {
  const store = await getStore();
  if (!store.ok) return new Response("Catalogue unavailable", { status: 503, headers: { "retry-after": "600" } });
  return new Response(feedCsv(store.products, SITE_URL), {
    headers: { "content-type": "text/csv; charset=utf-8", "cache-control": "public, max-age=0, s-maxage=3600" },
  });
}
