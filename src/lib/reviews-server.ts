import "server-only";
import { adminFetch } from "./catalogue";
import type { FeaturedReview, ReviewPage } from "./reviews";

/** How long the site keeps a product's reviews before asking the admin again (seconds). */
export const REVIEWS_REVALIDATE = 60;

/** A product's published reviews (first page), or null when the admin can't be reached. */
export async function fetchReviews(sku: string, q: { page?: number; photos?: boolean; sort?: string } = {}): Promise<ReviewPage | null> {
  try {
    const qs = new URLSearchParams();
    if (q.page && q.page > 1) qs.set("page", String(q.page));
    if (q.photos) qs.set("photos", "1");
    if (q.sort && q.sort !== "newest") qs.set("sort", q.sort);
    const res = await adminFetch(`/reviews/product/${encodeURIComponent(sku)}${qs.size ? `?${qs}` : ""}`, {
      next: { revalidate: REVIEWS_REVALIDATE, tags: ["reviews", `reviews:${sku}`] },
      headers: { accept: "application/json" },
    });
    if (!res.ok) return null;
    return (await res.json()) as ReviewPage;
  } catch (err) {
    console.error("[minimo] reviews unavailable:", err instanceof Error ? err.message : err);
    return null;
  }
}

/**
 * Published 4 and 5 star reviews of the home page's carousel and Trending
 * products, for the home strip. Cached for 10 minutes with the home page's
 * other lists, so it adds no work per visit. Empty (and the strip hidden)
 * until real reviews exist, or when the admin can't be reached.
 */
export async function fetchFeaturedReviews(skus: string[]): Promise<FeaturedReview[]> {
  const list = [...new Set(skus.filter((s) => /^[A-Za-z]{3,5}-\d{1,6}$/.test(s)).map((s) => s.toUpperCase()))].sort().slice(0, 40);
  if (!list.length) return [];
  try {
    const res = await adminFetch(`/reviews/featured?skus=${encodeURIComponent(list.join(","))}`, {
      next: { revalidate: 600, tags: ["reviews", "reviews:featured"] },
      headers: { accept: "application/json" },
    });
    if (!res.ok) return [];
    const out = (await res.json()) as { reviews?: FeaturedReview[] };
    return Array.isArray(out.reviews) ? out.reviews : [];
  } catch (err) {
    console.error("[minimo] featured reviews unavailable:", err instanceof Error ? err.message : err);
    return [];
  }
}
