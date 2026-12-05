import { NextResponse } from "next/server";
import { getPopular, getStore } from "@/lib/catalogue";
import { HERO_BOTTLES } from "@/lib/bottles";
import { productHref } from "@/lib/format";
import { pick } from "@/lib/popular";

/** The three pictures beside each header drop-down: carousel bottles, and what is trending. Public fields only. */
export async function GET() {
  const [store, popular] = await Promise.all([getStore(), getPopular()]);
  const card = (p: { name: string; sku: string; photoUrl: string | null }) => ({ name: p.name, href: productHref(p.sku), img: p.photoUrl });
  const withPhoto = (l: ReturnType<typeof pick>) => l.filter((p) => p.photoUrl).slice(0, 3).map(card);
  return NextResponse.json(
    {
      bottles: withPhoto(pick(popular.carousel.length ? popular.carousel : HERO_BOTTLES, store.bySku, 8)),
      shop: withPhoto(pick(popular.trending, store.bySku, 12)),
    },
    { headers: { "Cache-Control": "public, max-age=300" } },
  );
}
