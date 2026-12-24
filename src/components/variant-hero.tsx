"use client";

/*
 * The product page's photos and buy box, with the variant picker when the
 * product comes in two or more colours, designs, shapes or sizes.
 *
 * - One variant or none: no picker, the ordinary carousel of every photo.
 * - Two or more: the first available variant is picked to start with. Picking
 *   one shows its own photos; a variant without photos of its own shows the
 *   product's photos (never another variant's). Sold-out variants can't be picked.
 * - The pick goes into the cart line as "Colour: Red" so the shop packs the right one.
 */

import { useState } from "react";
import type { Compare } from "@/lib/compare";
import type { ProductVariant } from "@/lib/types";
import { BuyBox, Gallery, type BuyItem, type GalleryImage } from "./pdp-client";
import { SafeImg } from "./safe-img";
import { useShop } from "./shop-provider";
import type { ReactNode } from "react";

type Props = {
  name: string;
  wishId: string;
  /** The main photo (or sample art), when there is one. */
  main: GalleryImage[];
  /** Every further photo, the product's own and its variants', in order. */
  more: string[];
  /** The further photos that are the product's own. */
  own: string[];
  option: string | null;
  variants: ProductVariant[];
  item: BuyItem;
  eyebrow: string;
  badge: string | null;
  rating?: ReactNode;
  compare?: Compare;
  /** Every photo at once on a computer, all colours included (bottles). */
  grid?: boolean;
};

const photos = (name: string, urls: string[], from: number): GalleryImage[] => urls.map((src, i) => ({ src, alt: `${name}, photo ${i + from}`, sample: false }));

/**
 * A grid's photos: the picked colour's, then one of each other colour. The main
 * and group photos show the same colours again, so they join in only while some
 * colour has no photo of its own.
 */
export function gridPhotos(name: string, v: ProductVariant, variants: ProductVariant[], own: string[], main: GalleryImage[]): GalleryImage[] {
  const of = (x: ProductVariant, urls: string[]) => urls.map((src, i) => ({ src, alt: `${name}, ${x.name}${i ? `, photo ${i + 1}` : ""}`, sample: false }));
  const colours = [...of(v, v.photoUrls), ...variants.filter((x) => x !== v).flatMap((x) => of(x, x.photoUrls.slice(0, 1)))];
  if (variants.every((x) => x.photoUrls.length)) return colours;
  const group = [...main, ...photos(name, own, main.length + 1)];
  // A colour without a photo opens on the product's, never on another colour's.
  return v.photoUrls.length ? [...colours, ...group] : [...group, ...colours];
}

export function VariantHero({ name, wishId, main, more, own, option, variants, item, eyebrow, badge, rating, compare, grid }: Props) {
  const picking = variants.length > 1;
  const first = Math.max(0, variants.findIndex((v) => v.available));
  const [at, setAt] = useState(first);
  const v = picking ? variants[at] : null;
  const label = option ?? "Option";
  // How many of each colour or design are in the cart, shown on its button.
  const { cart, ready } = useShop();
  const held = (x: ProductVariant) => (ready ? cart.reduce((n, l) => (l.kind === item.kind && l.ref === item.ref && l.detail === `${label}: ${x.name}` ? n + l.qty : n), 0) : 0);

  let images: GalleryImage[];
  if (!v) images = [...main, ...photos(name, more, main.length + 1)];
  else if (grid) images = gridPhotos(name, v, variants, own, main);
  else if (v.photoUrls.length) images = photos(`${name}, ${v.name}`, v.photoUrls, 1).map((im, i) => (i === 0 ? { ...im, alt: `${name}, ${v.name}` } : im));
  else images = [...main, ...photos(name, own, main.length + 1)];

  const buy: BuyItem = v
    ? { ...item, detail: `${label}: ${v.name}`, image: v.photoUrls[0] ?? item.image, max: v.available ? item.max : 0 }
    : item;

  const picker = v ? (
    <div className="d-pdp-group d-var" data-variant-picker>
      <p className="d-opt-lbl" id="var-lbl">
        {label}: <b>{v.name}</b>
      </p>
      <div className="d-var-row" role="radiogroup" aria-labelledby="var-lbl">
        {variants.map((x, i) => {
          const on = i === at;
          const dot = option === "Colour" && x.swatch;
          const thumb = !dot && x.photoUrls[0];
          const n = held(x);
          return (
            <button
              key={x.name}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={x.available ? (n ? `${x.name}, ${n} in your cart` : x.name) : `${x.name}, sold out`}
              disabled={!x.available}
              className={`d-var-opt${dot ? " d-var-opt--dot" : thumb ? " d-var-opt--img" : ""}`}
              data-variant={x.name}
              onClick={() => {
                setAt(i);
                // Its photos go to the top of the grid; bring them into view when they are scrolled past.
                const g = grid ? document.querySelector(".d-gallery--grid") : null;
                if (g && g.getBoundingClientRect().top < 0) g.scrollIntoView({ block: "start", behavior: "smooth" });
              }}
            >
              {dot ? <i style={{ background: x.swatch! }} /> : thumb ? <SafeImg src={thumb} alt="" loading="lazy" decoding="async" /> : <span>{x.name}</span>}
              {n > 0 && <em className="d-var-count">{n}</em>}
            </button>
          );
        })}
      </div>
    </div>
  ) : null;

  return (
    <>
      {/* A new pick starts its photos from the first one. */}
      <Gallery key={v?.name ?? ""} images={images} wishId={wishId} name={name} fast={item.fast} grid={grid} />
      <BuyBox eyebrow={eyebrow} badge={badge} title={name} compare={compare} rating={rating} item={buy} picker={picker} />
    </>
  );
}
