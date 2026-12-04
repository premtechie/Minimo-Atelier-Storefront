import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/cards";
import { InnerHeader } from "@/components/header";
import { Offline } from "@/components/offline";
import { getPopular, getStore } from "@/lib/catalogue";
import { BOTTLE_TYPES, bottleType } from "@/lib/bottles";
import { COLLECTIONS, bottleTypeParam, groupOf } from "@/lib/collections";
import { featured } from "@/lib/store";
import { pick, withCover } from "@/lib/popular";
import { productHref } from "@/lib/format";
import { breadcrumbs, itemList, ldJson, pageMeta } from "@/lib/seo";

const PAGE = 24;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = COLLECTIONS[slug];
  if (!c) return {};
  return { title: c.title, description: c.desc, ...pageMeta(`/c/${slug}`, c.title, c.desc) };
}

export default async function Collection({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { slug } = await params;
  const c = COLLECTIONS[slug];
  if (!c) notFound();
  const sp = await searchParams;
  const page = Math.max(1, Math.min(50, Number(sp.page) || 1));
  const [store, popular] = await Promise.all([getStore(), slug === "trending" || slug === "best-sellers" ? getPopular() : null]);
  const live = store.live.map(withCover);
  const type = bottleTypeParam(sp.type);

  let items =
    slug === "trending" && popular
      ? pick(popular.trending, store.bySku, 40)
      : slug === "best-sellers" && popular
        ? pick(popular.best, store.bySku, 40)
        : slug === "bottles"
          ? featured(live.filter((p) => bottleType(p) && (type === "all" || bottleType(p) === type)))
          : slug === "new"
            ? featured(live.filter((p) => p.is_new))
            : slug === "under-99"
              ? featured(live.filter((p) => p.price <= 99))
              : featured(live.filter((p) => groupOf(p) === slug));
  items = items.filter((p) => p.availability !== "out_of_stock");
  const shown = items.slice(0, page * PAGE);
  const more = (n: number) => `/c/${slug}?${new URLSearchParams({ ...(type !== "all" ? { type } : {}), page: String(n) })}`;
  const ld = [breadcrumbs([["Home", "/"], [c.title, null]]), itemList(c.title, shown.map((p) => productHref(p.sku)))];

  return (
    <>
      <InnerHeader />
      <main id="main" className="m-wrap m-col">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(ld) }} />
        <Offline ok={store.ok} />
        <div className="m-col-head">
          <div>
            <p className="m-eyebrow">{c.eyebrow}</p>
            <h1 className="m-col-h1">{c.title}</h1>
            <p className="m-col-desc">{c.desc}</p>
          </div>
        </div>
        {slug === "bottles" && (
          <nav className="m-col-chips" aria-label="Bottle type">
            {BOTTLE_TYPES.map((t) => (
              <Link key={t.id} className={`m-chip ${type === t.id ? "is-on" : ""}`} href={t.id === "all" ? "/c/bottles" : `/c/bottles?type=${t.id}`} aria-current={type === t.id ? "page" : undefined}>
                {t.label}
              </Link>
            ))}
          </nav>
        )}
        <div className="m-col-bar">
          <p className="m-col-count">
            {items.length} {items.length === 1 ? "gift" : "gifts"}
          </p>
        </div>
        <div className="m-grid m-grid--3">
          {shown.map((p, i) => (
            <ProductCard key={p.sku} p={p} unit={null} rank={slug === "trending" || slug === "best-sellers" ? i + 1 : undefined} />
          ))}
        </div>
        {!items.length && store.ok && <p className="m-empty">Nothing here right now. Sold-out pieces are hidden.</p>}
        {shown.length < items.length && (
          <div className="m-col-more">
            <p>
              Showing {shown.length} of {items.length}
            </p>
            <Link className="m-btn m-btn--ghost" href={more(page + 1)} scroll={false}>
              Show more
            </Link>
          </div>
        )}
      </main>
    </>
  );
}
