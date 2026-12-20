import Link from "next/link";
import { inr, productHref } from "@/lib/format";
import type { Product } from "@/lib/types";

// The shop's own in-hand lifestyle photos: the product held at home, to show
// its real size and finish. They are product photos, styled by the shop, so
// they never carry a name, stars, a quote or "verified buyer", and they are
// never mixed into the customer reviews.

const NOTE = "Styled photos by Minimo Atelier, to show the size and finish.";

/** Product page: the product's in-hand photos in a sideways rail. */
export function InHandGallery({ name, photos }: { name: string; photos: string[] }) {
  if (!photos.length) return null;
  return (
    <section className="d-inhand" aria-labelledby="h-inhand">
      <div className="d-inhand-inner">
        <div className="d-sec-head">
          <div>
            <p className="d-eyebrow">In hand</p>
            <h2 id="h-inhand">How it looks in hand</h2>
          </div>
        </div>
        <ul className="m-inhand-row">
          {photos.map((src, i) => (
            <li key={src} className="m-inhand-shot">
              {/* eslint-disable-next-line @next/next/no-img-element -- served and CDN-cached by /img, no image optimisation */}
              <img src={src} alt={`${name}, held in hand ${i + 1}`} loading="lazy" decoding="async" width={600} height={600} />
            </li>
          ))}
        </ul>
        <p className="m-inhand-note">{NOTE}</p>
      </div>
    </section>
  );
}

/**
 * Home page: in-hand photos of the given products, in that order, one per
 * product first and then the rest, each linking to its product.
 */
export function inHandPicks(products: Product[], n = 10) {
  const withPhotos = products.filter((p) => p.inHandUrls.length);
  const out: { p: Product; src: string }[] = [];
  for (let round = 0; out.length < n && withPhotos.some((p) => p.inHandUrls[round]); round++) {
    for (const p of withPhotos) if (p.inHandUrls[round] && out.length < n) out.push({ p, src: p.inHandUrls[round] });
  }
  return out;
}

export function InHandStrip({ picks }: { picks: { p: Product; src: string }[] }) {
  if (!picks.length) return null;
  return (
    <section className="m-sec m-sec--jump" id="in-hand" aria-labelledby="h-inhand">
      <div className="m-wrap">
        <div className="m-sec-head">
          <div>
            <p className="m-eyebrow">In hand</p>
            <h2 className="m-h2" id="h-inhand">
              Bottles, up close
            </h2>
          </div>
        </div>
        <ul className="m-inhand-row">
          {picks.map(({ p, src }) => (
            <li key={src} className="m-inhand-shot">
              <Link href={productHref(p.sku)} className="m-inhand-link">
                {/* eslint-disable-next-line @next/next/no-img-element -- served and CDN-cached by /img, no image optimisation */}
                <img src={src} alt={`${p.name}, held in hand`} loading="lazy" decoding="async" width={600} height={600} />
                <span className="m-inhand-name">{p.name}</span>
                <span className="m-inhand-price">{inr(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="m-inhand-note">{NOTE}</p>
      </div>
    </section>
  );
}
