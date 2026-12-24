import Link from "next/link";
import { PackCard, ProductCard } from "@/components/cards";
import { HomeHeader } from "@/components/header";
import { BottleHero } from "@/components/bottle-hero";
import { BottleShelf } from "@/components/bottle-shelf";
import { HomeJump } from "@/components/home-jump";
import { Offline } from "@/components/offline";
import { SeoIntro } from "@/components/seo-intro";
import { Trust } from "@/components/trust";
import { getPopular, getStore } from "@/lib/catalogue";
import { BUDGET_BANDS } from "@/lib/merch";
import { bottleType, HERO_BOTTLES } from "@/lib/bottles";
import { fillTo, pick, withCover } from "@/lib/popular";
import { featured } from "@/lib/store";
import { QuoteCarousel } from "@/components/hero-quotes";
import { heroReviews } from "@/lib/reviews";
import { ReviewStrip } from "@/components/review-strip";
import { fetchFeaturedReviews } from "@/lib/reviews-server";

export const revalidate = 60;

export const metadata = { alternates: { canonical: "/" } };

const TILES = [
  ...BUDGET_BANDS.slice(0, 4).map((b) => ({ label: b.label, href: `/shop/return-gifts?budget=${b.id}`, art: b.art })),
  { label: "Hampers", href: "/build?mode=hampers", art: "/art/cards/tile-hampers.webp" },
  { label: "For Her", href: "/for-her", art: "/art/cards/tile-for-her.webp" },
  { label: "Bulk orders", href: "/bulk-orders", art: "/art/cards/tile-bulk.webp" },
];

const JUMP_ALL = [
  { id: "bottles", label: "Bottles & tumblers" },
  { id: "trending", label: "Trending this week" },
  { id: "reviews", label: "Reviews" },
  { id: "best", label: "Best sellers" },
  { id: "new", label: "New in" },
  { id: "collections", label: "All collections" },
];

export default async function Home() {
  const [store, popular] = await Promise.all([getStore(), getPopular()]);
  const live = store.live.map(withCover);
  const bottles = featured(live.filter((p) => bottleType(p) && p.photoUrl)).sort((a, b) => Number(HERO_BOTTLES.includes(b.sku)) - Number(HERO_BOTTLES.includes(a.sku)));
  // The carousel always shows five: what the shop picked for it in the admin
  // (else the chosen bottles), then other bottles with a photo, then bottles
  // that only have the category picture.
  const hero = fillTo(
    5,
    pick(popular.carousel.length ? popular.carousel : HERO_BOTTLES, store.bySku, 5),
    bottles.filter((p) => p.availability !== "out_of_stock"),
    featured(live.filter((p) => bottleType(p) && !p.photoUrl && p.art && p.availability !== "out_of_stock")),
  );
  const trending = pick(popular.trending, store.bySku);
  // Real reviews of the carousel and Trending pieces; the strip hides until there are some.
  const reviews = await fetchFeaturedReviews([...hero, ...trending].map((p) => p.sku));
  const quotes = heroReviews(reviews);
  const best = pick(popular.best, store.bySku);
  const fresh = featured(live.filter((p) => p.is_new && p.photoUrl)).slice(0, 8);
  // A row of one or two looks broken: New in shows from four new arrivals.
  const showNew = fresh.length >= 4;
  const tabs = JUMP_ALL.filter((t) => (t.id === "new" ? showNew : t.id === "trending" ? trending.length > 0 : t.id === "reviews" ? reviews.length > 0 : t.id === "best" ? best.length > 0 : true));
  return (
    <>
      <div className="m-home-top">
        <div className="m-home-bg" aria-hidden="true">
          <span className="m-band m-band--1" />
          <span className="m-band m-band--2" />
          <span className="m-band m-band--3" />
        </div>
        <HomeHeader />
        <main id="main">
          <div className="m-wrap">
            <Offline ok={store.ok} />
          </div>
          {hero.length > 0 && <BottleHero items={hero} reviews={quotes} />}
        </main>
        <Trust className="m-trust--in" />
      </div>
      <Trust className="m-trust--below" />
      <QuoteCarousel reviews={quotes} />
      <HomeJump tabs={tabs} />

      <section className="m-sec m-sec--jump" id="bottles" aria-labelledby="h-bottles">
        <div className="m-wrap">
          <div className="m-sec-head">
            <div>
              <p className="m-eyebrow">The bottle shop</p>
              <h2 className="m-h2" id="h-bottles">
                Bottles &amp; tumblers
              </h2>
            </div>
            <Link className="m-viewall" href="/search?q=bottle">
              View all →
            </Link>
          </div>
          <BottleShelf items={bottles} />
        </div>
      </section>

      {trending.length > 0 && (
        <section className="m-sec m-sec--jump m-sec--best" id="trending" aria-labelledby="h-trending">
          <div className="m-wrap">
            <div className="m-sec-head">
              <div>
                <p className="m-eyebrow">Selling fastest, last 14 days</p>
                <h2 className="m-h2" id="h-trending">
                  Trending this week
                </h2>
              </div>
            </div>
            <div className="m-hrow">
              {trending.map((p, i) => (
                <ProductCard key={p.sku} p={p} rank={i + 1} />
              ))}
            </div>
          </div>
        </section>
      )}

      {reviews.length > 0 && (
        <section className="m-sec m-sec--jump rq-home" id="reviews" aria-labelledby="h-reviews">
          <div className="m-wrap">
            <div className="m-sec-head">
              <div>
                <p className="m-eyebrow">From real buyers, online and in our store</p>
                <h2 className="m-h2" id="h-reviews">
                  Loved by our customers
                </h2>
              </div>
            </div>
            <ReviewStrip reviews={reviews} />
          </div>
        </section>
      )}

      {best.length > 0 && (
        <section className="m-sec m-sec--jump" id="best" aria-labelledby="h-best">
          <div className="m-wrap">
            <div className="m-sec-head">
              <div>
                <p className="m-eyebrow">In the most orders</p>
                <h2 className="m-h2" id="h-best">
                  Best sellers
                </h2>
              </div>
            </div>
            <div className="m-grid">
              {best.map((p, i) => (
                <ProductCard key={p.sku} p={p} rank={i + 1} />
              ))}
            </div>
          </div>
        </section>
      )}

      {showNew && (
        <section className="m-sec m-sec--jump m-sec--best" id="new" aria-labelledby="h-new">
          <div className="m-wrap">
            <div className="m-sec-head">
              <div>
                <p className="m-eyebrow">Just landed</p>
                <h2 className="m-h2" id="h-new">
                  New in
                </h2>
              </div>
              <Link className="m-viewall" href="/shop/return-gifts">
                View all →
              </Link>
            </div>
            <div className="m-hrow">
              {fresh.map((p) => (
                <ProductCard key={p.sku} p={p} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="m-sec m-sec--jump" id="collections" aria-labelledby="h-cats">
        <div className="m-wrap">
          <div className="m-sec-head">
            <h2 className="m-h2" id="h-cats">
              Shop by budget
            </h2>
            <Link className="m-viewall" href="/shop/return-gifts">
              View all →
            </Link>
          </div>
          <div className="m-tiles">
            {TILES.map((t) => (
              <Link key={t.label} href={t.href} className="m-tile">
                <span className="m-tile-media">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={t.art} alt="" loading="lazy" decoding="async" />
                </span>
                <span className="m-tile-label">{t.label}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {store.packs.length > 0 && (
        <section className="m-sec m-sec--best" aria-labelledby="h-packs">
          <div className="m-wrap">
            <div className="m-sec-head">
              <div>
                <p className="m-eyebrow">The fast path</p>
                <h2 className="m-h2" id="h-packs">
                  Ready-made packs
                </h2>
              </div>
              <Link className="m-viewall" href="/shop/return-gifts">
                View all →
              </Link>
            </div>
            <div className="m-grid">
              {store.packs.slice(0, 4).map((k) => (
                <PackCard key={k.id} k={k} />
              ))}
            </div>
          </div>
        </section>
      )}
      <SeoIntro />
    </>
  );
}
