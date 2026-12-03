import { NextResponse } from "next/server";
import { getStore } from "@/lib/catalogue";
import { packHref, productHref } from "@/lib/format";
import { parseQuery, rank, score } from "@/lib/search";

/**
 * Quick search for the search sheet (header and home page), shaped like
 * Bluebee's: the matching categories (as chips) and up to 8 packs and
 * in-stock pieces with their category and struck-through MRP, best match
 * first. Public fields only. Matching rules live in lib/search.
 */
export async function GET(req: Request) {
  const raw = (new URL(req.url).searchParams.get("q") ?? "").trim().slice(0, 60);
  const q = parseQuery(raw);
  if (!q.words.length && q.budget === null) return NextResponse.json({ hits: [], cats: [] });
  const store = await getStore();
  const packs = rank(store.packs, q, (k) => ({ name: `${k.name} pack`, extra: [k.theme, "return gift pack"], price: k.price }));
  const live = rank(store.live, q, (p) => ({ name: p.name, extra: [p.category], price: p.price }));
  const hits = [
    ...packs.map((k) => ({ name: `${k.name} pack`, cat: "Return gift pack", price: k.price, mrp: null, href: packHref(k.id), img: k.art })),
    ...live.map((p) => ({ name: p.name, cat: p.category, price: p.price, mrp: p.mrp && p.mrp > p.price ? p.mrp : null, href: productHref(p.sku), img: p.photoUrl ?? p.art })),
  ].slice(0, 8);
  const cats = q.words.length ? [...new Set(store.live.map((p) => p.category))].filter((c) => score({ words: q.words, budget: null }, { name: c, price: 0 }) > 0).slice(0, 4) : [];
  return NextResponse.json({ hits, cats }, { headers: { "Cache-Control": "public, max-age=60" } });
}
