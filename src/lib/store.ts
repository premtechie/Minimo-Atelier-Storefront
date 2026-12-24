import type { ApiCatalogue, Pack, Product, ResolvedPack, Section } from "./types";
import { cardArtFor, COMBO_RATE, cutoutFor, herGroupFor, PACKS, roleFor, sectionsFor, tabFor } from "./merch";
import { pairCandidates } from "./pairings";
import type { CartExtras } from "./cart";
import { addOn, stockCap } from "./add-on";

export { stockCap };

export type Store = {
  ok: boolean;
  products: Product[];
  /** Products a shopper can buy now (out of stock is hidden from lists, plan section 6). */
  live: Product[];
  bySku: Map<string, Product>;
  packs: ResolvedPack[];
  /**
   * Each product's description by SKU, for its own page only. It is kept off
   * Product because product cards are client components: on Product it would
   * be sent to the browser with every card on every list.
   */
  descriptions: Map<string, string>;
};

/** "{id}-{version}" from the admin → this site's URL for that photo, or nothing when malformed. */
function photoUrls(sku: string, list: string[]) {
  return list.flatMap((m) => {
    const hit = /^([0-9a-f-]{36})-(\d{1,12})$/i.exec(m);
    return hit ? [`/img/${sku.toLowerCase()}/${hit[1].toLowerCase()}?v=${hit[2]}`] : [];
  });
}

export function toProduct(api: ApiCatalogue["products"][number]): Product {
  // The description stays in Store.descriptions, off the cards (see Store).
  const { description, ...p } = api;
  void description;
  const morePhotoUrls = photoUrls(p.sku, p.more_photos ?? []);
  const variantList = (p.variants ?? []).map((v) => ({ name: v.name, swatch: v.swatch, available: v.available, photoUrls: photoUrls(p.sku, v.photos) }));
  const ofVariants = new Set(variantList.flatMap((v) => v.photoUrls));
  return {
    ...p,
    // Served from this site (src/app/img), never straight from the admin.
    photoUrl: p.photo_version ? `/img/${p.sku.toLowerCase()}?v=${p.photo_version}` : null,
    morePhotoUrls,
    ownPhotoUrls: morePhotoUrls.filter((u) => !ofVariants.has(u)),
    variantList,
    art: cardArtFor(p.category_slug, p.name),
    cutout: cutoutFor(p.category_slug),
    sections: sectionsFor(p.category_slug, p.name),
    role: roleFor(p.category_slug),
    tab: tabFor(p.category_slug),
    herGroup: herGroupFor(p.category_slug),
  };
}

export function resolvePack(pack: Pack, bySku: Map<string, Product>): ResolvedPack | null {
  const bagProduct = bySku.get(pack.bag);
  if (!bagProduct) return null;
  const tagProduct = pack.tag ? bySku.get(pack.tag) ?? null : null;
  const parts: ResolvedPack["parts"] = [];
  for (const it of pack.items) {
    const product = bySku.get(it.sku);
    if (!product) return null; // a piece was deleted in the admin: the pack can't be made
    parts.push({ product, qty: it.qty });
  }
  const all = [...parts, { product: bagProduct, qty: 1 }, ...(tagProduct ? [{ product: tagProduct, qty: 1 }] : [])];
  const gross = all.reduce((s, x) => s + x.product.price * x.qty, 0);
  const price = pack.combo ? Math.round(gross * (1 - COMBO_RATE)) : gross;
  const canMake = Math.min(...all.map((x) => Math.floor(stockCap(x.product) / x.qty)));
  return { ...pack, price, gross, parts, bagProduct, tagProduct, canMake };
}

export function buildCatalogue(data: ApiCatalogue | null): Store {
  const products = (data?.products ?? []).map((p) => toProduct(p));
  const bySku = new Map(products.map((p) => [p.sku, p]));
  const packs = PACKS.map((k) => resolvePack(k, bySku)).filter((k): k is ResolvedPack => !!k && k.canMake > 0);
  const descriptions = new Map((data?.products ?? []).flatMap((p) => (p.description?.trim() ? [[p.sku, p.description.trim()] as const] : [])));
  return { ok: !!data, products, live: products.filter((p) => p.availability !== "out_of_stock"), bySku, packs, descriptions };
}

export const inSection = (list: Product[], s: Section) => list.filter((p) => p.sections.includes(s));

/** Newest and photographed first, then cheapest: a stand-in for "popular" until the admin shares sales. */
export function featured(list: Product[]) {
  return [...list].sort((a, b) => Number(!!b.photoUrl) - Number(!!a.photoUrl) || Number(b.is_new) - Number(a.is_new) || a.price - b.price);
}

/**
 * "Goes well with" picks. With a product, its researched pairings come first
 * (src/lib/pairings.ts); when fewer than wanted are in stock, or for the cart
 * and packs, the rest are gift bags and little extras as before.
 */
export function pairsFor(store: Store, opts: { skip: Set<string>; bags: number; extras: number; tab?: string | null; sku?: string }) {
  const ok = (p: Product) => !opts.skip.has(p.sku) && stockCap(p) > 0 && !!(p.photoUrl ?? p.art);
  const want = opts.bags + opts.extras;
  const curated = opts.sku
    ? pairCandidates(opts.sku).flatMap((s) => {
        const p = store.bySku.get(s);
        return p && ok(p) ? [p] : [];
      }).slice(0, want)
    : [];
  let picks: Product[];
  if (curated.length >= want) picks = curated;
  else if (curated.length > 0) {
    // Top up from the same shelf rather than with unrelated extras.
    const have = new Set(curated.map((p) => p.sku));
    const more = featured(store.live.filter((p) => ok(p) && !have.has(p.sku) && p.tab === opts.tab && p.role !== "packaging"));
    picks = [...curated, ...more].slice(0, want);
  } else {
    const bags = featured(store.live.filter((p) => p.role === "packaging" && ok(p))).slice(0, opts.bags);
    const pool = store.live.filter((p) => p.role === "filler" && ok(p));
    const sameTab = opts.tab ? pool.filter((p) => p.tab === opts.tab) : [];
    picks = [...bags, ...featured(sameTab.length >= opts.extras ? sameTab : pool).slice(0, opts.extras)];
  }
  return picks.map(addOn);
}

/** What the cart panel needs from today's catalogue: every product's price and stock, and what to offer beside the cart. */
export function cartExtras(store: Store): CartExtras {
  const items: CartExtras["items"] = {};
  for (const p of store.products) {
    const cap = stockCap(p);
    items[p.sku] = [p.price, Number.isFinite(cap) ? cap : null, p.mrp && p.mrp > p.price ? p.mrp : null];
  }
  const single = featured(store.live.filter((p) => !!p.photoUrl && !p.sections.includes("return-gifts") && p.category_slug !== "gift-hampers" && stockCap(p) > 0)).slice(0, 8);
  return { items, pairs: [...single.map(addOn), ...pairsFor(store, { skip: new Set(), bags: 1, extras: 5 })] };
}
