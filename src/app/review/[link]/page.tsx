import type { Metadata } from "next";
import { InnerHeader } from "@/components/header";
import { ReviewOrder } from "@/components/review-order";

export const metadata: Metadata = { title: "Review your order", robots: { index: false, follow: false }, referrer: "no-referrer" };

// /review/<signed link> from the order's review request (email or WhatsApp):
// the order's pieces, each with a Write a review button. No sign-in needed.
export default async function ReviewYourOrder({ params }: PageProps<"/review/[link]">) {
  const { link } = await params;
  return (
    <>
      <InnerHeader />
      <main id="main" className="rq-order" data-clarity-mask="true">
        <ReviewOrder link={decodeURIComponent(link)} />
      </main>
    </>
  );
}
