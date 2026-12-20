"use client";

import { useState } from "react";
import type { FeaturedReview } from "@/lib/reviews";
import { ReviewCard } from "./review-card";
import { PhotoViewer } from "./reviews";

/** The home page's reviews: real buyers of the carousel and Trending pieces. */
export function ReviewStrip({ reviews }: { reviews: FeaturedReview[] }) {
  const [viewer, setViewer] = useState<{ ids: string[]; at: number } | null>(null);
  return (
    <>
      <div className="rq-grid">
        {reviews.map((r) => (
          <ReviewCard key={r.id} r={r} product={r.product} onPhoto={(at) => setViewer({ ids: r.photos.map((p) => p.id), at })} />
        ))}
      </div>
      {viewer && <PhotoViewer ids={viewer.ids} start={viewer.at} onClose={() => setViewer(null)} />}
    </>
  );
}
