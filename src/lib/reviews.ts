/*
 * Customer reviews as the website shows them. The admin keeps every review
 * and photo; a review appears only after the shop approves it, and only
 * shoppers with a paid purchase of the product can write one.
 */

export type ReviewPhoto = { id: string; width: number; height: number };
export type PublicReview = {
  id: string;
  rating: number;
  title: string;
  body: string;
  name: string;
  verified: boolean;
  /** Where the buyer is from, such as "Gachibowli, Hyderabad". Missing from an older admin. */
  location?: string | null;
  /** web: a website order · store: bought in the shop (the shop typed in their review). Missing from an older admin. */
  source?: "web" | "store";
  date: string;
  photos: ReviewPhoto[];
  reply: string | null;
};
export type ReviewSummary = { average: number; count: number; stars: Record<"1" | "2" | "3" | "4" | "5", number>; photos: number };
export type ReviewPage = { summary: ReviewSummary; photo_ids: string[]; reviews: PublicReview[]; page: number; more: boolean };

export type MyReview = { id: string; rating: number; title: string; body: string; status: "pending" | "published" | "hidden"; display_name: string; photos: ReviewPhoto[] };
export type Eligibility =
  | { state: "signed_out" | "not_found" }
  | { state: "not_bought"; product: { sku: string; name: string } }
  | { state: "can_review" | "reviewed"; product: { sku: string; name: string }; review: MyReview | null; display_name: string };

export const MAX_PHOTOS = 4;
export const TITLE_MAX = 80;
export const BODY_MIN = 10;
export const BODY_MAX = 1500;
/** The largest original a shopper may pick; it is shrunk on their phone before upload. */
export const PICK_MAX_BYTES = 15 * 1024 * 1024;

export const reviewPhotoUrl = (id: string) => `/img/review/${id}`;
export const EMPTY_SUMMARY: ReviewSummary = { average: 0, count: 0, stars: { "1": 0, "2": 0, "3": 0, "4": 0, "5": 0 }, photos: 0 };

export function reviewDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}

/** A review on the home page's strip, with the product it is about. */
export type FeaturedReview = PublicReview & { product: { sku: string; name: string } };

/** "18 Dec" this year, "18 Dec 2025" before. */
export function shortReviewDate(iso: string, now = new Date()) {
  const d = new Date(iso);
  const sameYear = d.toLocaleDateString("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" }) === now.toLocaleDateString("en-IN", { year: "numeric", timeZone: "Asia/Kolkata" });
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }), timeZone: "Asia/Kolkata" });
}

/** "Priya S." → "PS"; "Akshaya" → "A". */
export function initialsOf(name: string) {
  const parts = name.replace(/[^\p{L}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  return (parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0]?.[0] ?? "")).toUpperCase();
}

/**
 * The reviews for the cards beside the home carousel: only the ones checked
 * against a sale (a website order or a bill number). Until there are some, the
 * cards say store facts instead.
 */
export function heroReviews(reviews: FeaturedReview[], max = 8) {
  return reviews.filter((r) => r.verified && r.rating >= 4 && r.body.trim().length > 0).slice(0, max);
}
