import "server-only";
import { readFile } from "node:fs/promises";
import { ApiCatalogue, type ApiCatalogue as Catalogue } from "./types";
import { borrowPhotos, buildCatalogue, type Store } from "./store";
import { unstable_cache } from "next/cache";
import { z } from "zod";
import { BEST, TRENDING } from "./popular";

/**
 * The admin console that owns products, prices and stock. Only this site's
 * servers talk to it, with ADMIN_API_KEY; shoppers' browsers never see the
 * admin's address or the key (both are server-only environment variables).
 */
export const ADMIN_URL = (process.env.ADMIN_URL || "https://admin.minimoatelier.in").replace(/\/+$/, "");
const KEY_HEADER = "x-storefront-key";

/** How often a page asks the admin again (seconds). */
export const REVALIDATE = 60;

/** A call to the admin's storefront API, with the server-to-server key. */
export function adminFetch(path: string, init: RequestInit & { next?: { revalidate?: number; tags?: string[] } } = {}) {
  const key = process.env.ADMIN_API_KEY;
  if (!key) throw new Error("ADMIN_API_KEY is not set");
  // Which site is asking: a preview gets test sign-in codes, never real SMS.
  const env = process.env.VERCEL_ENV || "development";
  // Admin previews sit behind Vercel's login; a preview of this site passes
  // that gate with the admin project's automation bypass secret.
  const bypass = process.env.ADMIN_PROTECTION_BYPASS;
  const headers: Record<string, string> = { [KEY_HEADER]: key, "x-storefront-env": env };
  if (bypass) headers["x-vercel-protection-bypass"] = bypass;
  return fetch(`${ADMIN_URL}/api/v1/storefront${path}`, { ...init, headers: { ...init.headers, ...headers } });
}

async function fetchCatalogue(): Promise<Catalogue | null> {
  try {
    if (process.env.CATALOGUE_FIXTURE) {
      return ApiCatalogue.parse(JSON.parse(await readFile(process.env.CATALOGUE_FIXTURE, "utf8")));
    }
    // Cached on this site's servers for a minute (the admin never lets a CDN cache it).
    const res = await adminFetch("/catalogue", { next: { revalidate: REVALIDATE, tags: ["catalogue"] }, headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`catalogue ${res.status}`);
    return ApiCatalogue.parse(await res.json());
  } catch (err) {
    // A shop page is better than an error page: it shows "back in a moment"
    // and the next request (at most a minute later) tries again.
    console.error("[minimo] catalogue unavailable:", err instanceof Error ? err.message : err);
    return null;
  }
}

/** Today's catalogue, grouped for the site; `ok` is false when the admin couldn't be reached. */
export async function getStore(): Promise<Store> {
  const store = buildCatalogue(await fetchCatalogue());
  return PHOTOS_FROM ? borrowPhotos(store, PHOTOS_FROM, livePhotoSkus) : store;
}

/**
 * Preview only, and off unless PREVIEW_LIVE_PHOTOS=1: the preview database has
 * few photos, so a product without one can show the live website's photo of the
 * same SKU. Off by default because every fresh preview deploy checked every SKU
 * against the live site at once (thousands of live /img and admin photo calls
 * per deploy), which used up the free plan's CPU allowance. Never on production.
 */
const PHOTOS_FROM =
  process.env.VERCEL_GIT_COMMIT_REF === "preview" && process.env.PREVIEW_LIVE_PHOTOS === "1" ? "https://www.minimoatelier.in" : null;

async function hasPhoto(url: string) {
  try {
    const res = await fetch(url, { method: "HEAD", cache: "no-store" });
    return res.ok && /^image\//.test(res.headers.get("content-type") ?? "");
  } catch {
    return false;
  }
}

/** Which of these SKUs have a photo on the live site. Checked once a day, not on every page view. */
const livePhotoSkus = unstable_cache(
  async (skus: string[]) => {
    const found: string[] = [];
    for (let i = 0; i < skus.length; i += 25)
      await Promise.all(skus.slice(i, i + 25).map(async (sku) => (await hasPhoto(`${PHOTOS_FROM}/img/${sku.toLowerCase()}`)) && found.push(sku)));
    return found;
  },
  ["live-photo-skus"],
  { revalidate: 86400 },
);


const ApiPopular = z.object({ carousel: z.array(z.string()).default([]), trending: z.array(z.string()), best: z.array(z.string()) });

/**
 * The home page's carousel, "Trending this week" and "Best sellers": SKUs,
 * what the shop picked in the admin first, then the most sold on every channel. Falls back
 * to the 4 Dec 2026 snapshot when the admin can't be reached or has no sales
 * yet (a fresh preview database), so the sections are never empty.
 */
export async function getPopular(): Promise<{ carousel: string[]; trending: string[]; best: string[] }> {
  if (process.env.CATALOGUE_FIXTURE) return { carousel: [], trending: TRENDING, best: BEST };
  try {
    const res = await adminFetch("/popular", { next: { revalidate: REVALIDATE * 10, tags: ["popular"] }, headers: { accept: "application/json" } });
    if (!res.ok) throw new Error(`popular ${res.status}`);
    const out = ApiPopular.parse(await res.json());
    return { carousel: out.carousel, trending: out.trending.length ? out.trending : TRENDING, best: out.best.length ? out.best : BEST };
  } catch (err) {
    console.error("[minimo] popular lists unavailable:", err instanceof Error ? err.message : err);
    return { carousel: [], trending: TRENDING, best: BEST };
  }
}
