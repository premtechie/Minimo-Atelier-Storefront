import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCard } from "@/components/cards";
import { InnerHeader } from "@/components/header";
import { Suspense } from "react";
import { Care, Crumbs, deliveryItems, Facts, Faq, Related, Story, type CareItem } from "@/components/pdp";
import { BottleDetails } from "@/components/bottle-details";
import { Pairs, type GalleryImage } from "@/components/pdp-client";
import { VariantHero } from "@/components/variant-hero";
import { RatingLink, ReviewsSection } from "@/components/reviews";
import { fetchReviews } from "@/lib/reviews-server";
import { getPopular, getStore } from "@/lib/catalogue";
import { inr } from "@/lib/format";
import { featured, pairsFor, stockCap } from "@/lib/store";
import { SITE_URL } from "@/lib/whatsapp";
import { abs, breadcrumbs, ldJson, pageMeta, STORE_ID } from "@/lib/seo";
import type { Product } from "@/lib/types";
import { compareFor, compareSnippet } from "@/lib/compare";
import { bottleType, DIMENSION_PICS, MATERIAL_PICS } from "@/lib/bottles";
import { careTips, fillTips, readDescription, type CareTip } from "@/lib/description";

export const revalidate = 60;

// Without this, Next renders a product page afresh on every view and on every
// card prefetch (each one a paid Vercel function call). Returning no paths keeps
// builds quick: each page is made on its first visit, then served from the cache
// and refreshed in the background at most once a minute, like the shop pages.
export async function generateStaticParams() {
  return [];
}

async function find(sku: string) {
  const store = await getStore();
  return { store, p: store.bySku.get(decodeURIComponent(sku).toUpperCase()) };
}

export async function generateMetadata({ params }: { params: Promise<{ sku: string }> }): Promise<Metadata> {
  const { p } = await find((await params).sku);
  if (!p) return { title: "Not found" };
  const title = seoTitle(p);
  const description = describe(p);
  const meta = pageMeta(`/product/${p.sku.toLowerCase()}`, title, description);
  // Shared on WhatsApp, the product's own photo shows instead of the shop card.
  const photo = p.photoUrl ? [{ url: p.photoUrl, alt: p.name }] : null;
  return {
    title: { absolute: `${title} · Minimo Atelier` },
    description,
    ...meta,
    ...(photo ? { openGraph: { ...meta.openGraph, images: photo }, twitter: { ...meta.twitter, images: [photo[0].url] } } : {}),
  };
}

const isGift = (p: Product) => p.sections.includes("return-gifts");
/** "Unicorn Pencil Pack, return gift for kids, ₹49": what people search for, with the price. */
function seoTitle(p: Product) {
  const kind = isGift(p) ? "Return gift for kids" : p.sections.includes("for-her") ? "Gift for her" : p.sections.includes("for-him") ? "Gift for him" : "Kids' gift";
  return `${p.name}, ${inr(p.price)}: ${kind} in Hyderabad`;
}
function describe(p: Product) {
  // Only a product that really is the lowest price we found says so in search results.
  const vs = compareSnippet(compareFor(p.price, p.price_check));
  return (vs ? `${vs} ` : "") + base(p);
}
function base(p: Product) {
  return isGift(p)
    ? `Buy ${p.name} as a birthday return gift for ${inr(p.price)} a piece. ${p.category}${p.material ? `, ${p.material}` : ""}. Mix it into a return-gift bag, gift-wrapped and name-tagged in 48 hours. Delivered by courier across India.`
    : `Buy ${p.name} for ${inr(p.price)} at Minimo Atelier, Hyderabad. ${p.category}${p.material ? `, ${p.material}` : ""}. Gift-wrapped with a card, packed in 48 hours. Delivered by courier across India.`;
}

export default async function ProductPage({ params }: { params: Promise<{ sku: string }> }) {
  const { store, p } = await find((await params).sku);
  if (!p) notFound();
  const gift = p.sections.includes("return-gifts");
  // Bottles ship in 24 h; everything else is packed in 48 h.
  const fast = bottleType(p) !== null;
  // Jewellery's breadcrumb leads to the Jewellery page rather than For her.
  const sec = p.sections.includes("jewellery") ? "jewellery" : p.sections[0] ?? "kids";
  const secName = { "return-gifts": "Return gifts", kids: "Kids' favourites", "for-her": "For her", "for-him": "For him", jewellery: "Jewellery" }[sec];
  const secHref = sec === "for-her" || sec === "for-him" || sec === "jewellery" ? `/${sec}` : `/shop/${sec}`;
  const related = featured(store.live.filter((x) => x.category_slug === p.category_slug && x.sku !== p.sku)).slice(0, 4);
  const more = related.length < 4 ? featured(store.live.filter((x) => x.sections.includes(sec) && x.sku !== p.sku && !related.includes(x))).slice(0, 4 - related.length) : [];
  const cap = stockCap(p);
  const url = `${SITE_URL}/product/${p.sku.toLowerCase()}`;
  const [reviews, popular] = await Promise.all([fetchReviews(p.sku), getPopular()]);
  const summary = reviews?.summary;
  const rated = summary && summary.count > 0 ? summary : null;
  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${url}#product`,
      name: p.name,
      sku: p.sku,
      category: p.category,
      description: store.descriptions.get(p.sku) ?? describe(p),
      ...(p.material ? { material: p.material } : {}),
      brand: { "@type": "Brand", name: "Minimo Atelier" },
      image: p.photoUrl ? [abs(p.photoUrl)] : p.art ? [abs(p.art)] : undefined,
      offers: {
        "@type": "Offer",
        url,
        price: p.price,
        priceCurrency: "INR",
        itemCondition: "https://schema.org/NewCondition",
        availability: `https://schema.org/${p.availability === "out_of_stock" ? "OutOfStock" : p.availability === "few_left" ? "LimitedAvailability" : "InStock"}`,
        seller: { "@id": STORE_ID },
      },
      // Only real, approved reviews from verified buyers.
      ...(rated && reviews
        ? {
            aggregateRating: { "@type": "AggregateRating", ratingValue: rated.average, reviewCount: rated.count, bestRating: 5, worstRating: 1 },
            review: reviews.reviews.slice(0, 5).map((r) => ({
              "@type": "Review",
              reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5, worstRating: 1 },
              author: { "@type": "Person", name: r.name },
              datePublished: r.date.slice(0, 10),
              ...(r.title ? { name: r.title } : {}),
              reviewBody: r.body,
            })),
          }
        : {}),
    },
    breadcrumbs([["Home", "/"], [secName, secHref], [p.name, null]]),
  ];

  const main: GalleryImage[] = p.photoUrl ? [{ src: p.photoUrl, alt: p.name, sample: false, fallback: p.art }] : p.art ? [{ src: p.art, alt: p.name, sample: true }] : [];
  // The shop's further photos follow the main one; a broken one just hides.
  const images: GalleryImage[] = [...main, ...p.morePhotoUrls.map((src, i) => ({ src, alt: `${p.name}, photo ${i + 2}`, sample: false }))];
  const pairs = pairsFor(store, { skip: new Set([p.sku]), bags: gift ? 1 : 0, extras: gift ? 2 : 3, tab: p.tab, sku: p.sku });
  const description = store.descriptions.get(p.sku);
  const said = description ? readDescription(description) : null;
  // The details lead with a photo the shopper hasn't just seen large; the main one only when there is no other.
  const real = images.filter((i) => !i.sample);
  const photos = (real.length > 1 ? [...real.slice(1), real[0]] : real).map(({ src, alt }) => ({ src, alt }));
  const service: CareItem[] = [
    gift ? { icon: "gift", value: "Gift bags", label: "Wrapped and tagged by hand" } : { icon: "gift", value: "Gift wrap", label: "By hand, with a card" },
    ...deliveryItems(fast),
  ];
  // One short row. The category, options and "per piece" are already said beside the photo.
  const facts: CareItem[] = [
    ...(p.capacity ? [{ icon: "bottle", value: p.capacity, label: "Capacity" } as CareItem] : []),
    ...(p.material ?? said?.specs.materials ? [{ icon: "gem", value: (p.material ?? said?.specs.materials)!, label: "Material" } as CareItem] : []),
    ...(p.availability === "few_left" ? [{ icon: "box", value: `Only ${p.left} left`, label: "In stock" } as CareItem] : []),
    ...(said?.specs.size ? [{ icon: "ruler", value: said.specs.size, label: "Size" } as CareItem] : []),
    ...(said?.specs.weight ? [{ icon: "box", value: said.specs.weight, label: "Weight" } as CareItem] : []),
    ...service,
  ];

  // The shop's own care words win; the general ones are for everything else.
  const care = said?.care.length
    ? careTips(said.care)
    : {
        tips: [
          ...(fast ? careTips(["Hand wash with warm soapy water and dry before storing"]).tips : careTips(["Wipe with a dry cloth", "Keep out of direct sun"]).tips),
          gift ? { icon: "shield", label: "Small parts, 3 years and up" } : { icon: "hand", label: "Handle with care" },
        ] as CareTip[],
        notes: [],
      };

  return (
    <>
      <InnerHeader />
      <main id="main" className={`dz d-pdp${fast ? " d-pdp--bottle" : ""}`}>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(jsonLd) }} />
        <Crumbs back={secHref} trail={[["Home", "/"], [secName, secHref], [p.name, null]]} />
        <section className="d-pdp-hero">
          <div className="d-pdp-grid d-pdp-grid--fold">
            <VariantHero
              grid={fast}
              name={p.name}
              wishId={p.sku}
              main={main}
              more={p.morePhotoUrls}
              own={p.ownPhotoUrls}
              option={p.variant_option ?? null}
              variants={p.variantList}
              eyebrow={p.capacity ? `${p.category} · ${p.capacity}` : p.category}
              badge={popular.trending.slice(0, 12).includes(p.sku) ? "Trending" : p.is_new ? "New arrival" : null}
              compare={compareFor(p.price, p.price_check)}
              rating={rated ? <RatingLink average={rated.average} count={rated.count} /> : null}
              item={{ kind: "product", ref: p.sku, name: p.name, price: p.price, image: p.photoUrl ?? p.art, parts: [{ sku: p.sku, qty: 1 }], max: cap, bulk: gift, nameTag: false, mrp: p.mrp, hamper: p.category_slug === "gift-hampers", fast, material: p.material }}
            />
          </div>
        </section>
        {/* A bottle's photos are all beside the buy box, so its details go without repeating them. */}
        {fast ? (
          <BottleDetails
            name={p.name}
            said={said}
            fallback={`${p.name}, sold ${gift ? "per piece" : "as a single gift. We can wrap it and add a card"}.`}
            capacity={p.capacity}
            material={p.material}
            pic={DIMENSION_PICS[p.sku]}
            materialPics={MATERIAL_PICS[p.sku]}
            care={{ ...care, tips: fillTips(care.tips) }}
            service={service}
          />
        ) : (
          <>
            <Story
              name={p.name}
              lede={gift ? "A piece kids actually use, picked for party bags." : "Picked for gifting, from the shelf in our store."}
              description={description}
              photos={photos}
              body={`${p.name}, sold ${gift ? "per piece. Mix it into a ready-made pack or your own return-gift bag" : "as a single gift. We can wrap it and add a card"}.`}
            />
            <Facts items={facts} more={said?.more} />
            <Care id="h-care" eyebrow="Care" title="Easy to look after" items={fillTips(care.tips)} notes={care.notes} left />
          </>
        )}
        <Suspense>
          <ReviewsSection sku={p.sku} name={p.name} initial={reviews} />
        </Suspense>
        {pairs.length > 0 && images[0] && <Pairs self={{ name: p.name, price: p.price, img: images[0].src }} pairs={pairs} />}
        <Faq fast={fast} />
        {related.length + more.length > 0 && (
          <Related title="You may also like">
            {[...related, ...more].map((x) => (
              <ProductCard key={x.sku} p={x} unit={gift ? "per piece" : null} />
            ))}
          </Related>
        )}
      </main>
    </>
  );
}
