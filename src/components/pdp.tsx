import Link from "next/link";
import { SafeImg } from "./safe-img";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import { Stars } from "./stars";
import { COD_ON } from "@/lib/cod";
import { readDescription, splitPoints, type Described } from "@/lib/description";
import { productHref } from "@/lib/format";
import { POLICY } from "@/lib/merch";

/*
 * The product page's static sections, in the approved design's markup
 * (its mm- classes are d- here; rules in styles/design/pdp.css).
 */

export function Crumbs({ trail, back }: { trail: [string, string | null][]; back: string }) {
  return (
    <div className="d-pdp-header">
      <Link className="d-pdp-back" href={back}>
        <Icon name="arrowL" size={16} /> Back
      </Link>
      <nav className="d-pdp-breadcrumb" aria-label="Breadcrumb">
        {trail.map(([label, href], i) => (
          <span key={label} style={{ display: "contents" }}>
            {i > 0 && <span>/</span>}
            {href ? <Link href={href}>{label}</Link> : <span aria-current="page">{label}</span>}
          </span>
        ))}
      </nav>
    </div>
  );
}

export type StoryPhoto = { src: string; alt: string };

const SERVICE = (fast?: boolean) => ["Gift-wrapped and name-tagged by hand", "Everything comes from stock in our store", fast ? "Ships in 24 hours" : "Packed in 48 hours, 24 h rush when stock allows"];

function Ticks({ items }: { items: string[] }) {
  return (
    <ul className="d-story-points">
      {items.map((t) => (
        <li key={t}>
          <span className="d-story-tick">
            <Icon name="check" size={12} />
          </span>
          {t}
        </li>
      ))}
    </ul>
  );
}

function StoryPic({ photo }: { photo: StoryPhoto }) {
  return (
    <div className="d-story-pic">
      <SafeImg src={photo.src} alt={photo.alt} loading="lazy" decoding="async" />
    </div>
  );
}

/**
 * What it is and why to buy it: a band with a large photo and the opening of
 * the shop's description, then its selling points beside more of the product's
 * photos, and the points left over as a ticked list. Without a description it
 * is the band alone, with the shop's service points.
 */
export function Story({ name, lede, body, description, photos, fast }: { name: string; lede: string; body: string; description?: string | null; photos: StoryPhoto[]; fast?: boolean }) {
  const d = description ? readDescription(description) : null;
  const [first, ...rest] = photos;
  const { rows, ticks } = splitPoints(d?.points ?? [], Math.min(rest.length, 3));
  const paras = d ? d.intro : [body];
  return (
    <>
      <section className="d-story" aria-labelledby="h-about">
        <div className={`d-story-inner${first ? "" : " d-story-inner--text"}`}>
          {first && <StoryPic photo={first} />}
          <div className="d-story-text">
            <p className="d-eyebrow">About {name}</p>
            <h2 className="d-story-lede" id="h-about">
              {d ? d.lead ?? name : lede}
            </h2>
            {paras.map((t) => (
              <p key={t} className="d-story-body">
                {t}
              </p>
            ))}
            {!d?.points.length && <Ticks items={SERVICE(fast)} />}
          </div>
        </div>
      </section>
      {rows.length + ticks.length > 0 && (
        <section className="d-love" aria-labelledby="h-love">
          <div className="d-love-inner">
            <h2 className="d-section-title" id="h-love">
              Why you&apos;ll love it
            </h2>
            {rows.map((p, i) => (
              <div key={p.title} className="d-love-row">
                <StoryPic photo={rest[i]} />
                <div>
                  <h3 className="d-love-title">{p.title}</h3>
                  {p.text && <p className="d-story-body">{p.text}</p>}
                </div>
              </div>
            ))}
            {ticks.length > 0 && <Ticks items={ticks.map((p) => p.line)} />}
          </div>
        </section>
      )}
    </>
  );
}

/** One round icon: a caption, or a value ("710 ml") over what it is ("Capacity"). */
export type CareItem = { label: string; value?: string; icon?: IconName; img?: string; href?: string };

/** The facts in one short row of round icons, all in view. `more` is anything else the shop wrote about it. */
export function Facts({ items, more, about }: { items: CareItem[]; more?: string[]; /** The shop's description in words alone, above the row. */ about?: Described | null }) {
  const words = about ? [about.lead, ...about.intro].filter(Boolean).join(" ") : "";
  return (
    <section className="d-facts" aria-labelledby="h-details">
      <IconRow id="h-details" eyebrow="Details" title="At a glance" items={items} notes={more} left>
        {about && (
          <div className="d-facts-about">
            {words && <p className="d-story-body">{words}</p>}
            {about.points.length > 0 && <Ticks items={about.points.map((p) => p.line)} />}
          </div>
        )}
      </IconRow>
    </section>
  );
}

/** How every order travels, for products and packs alike. */
export const deliveryItems = (fast?: boolean): CareItem[] => [
  { icon: "clock", value: fast ? "24 hours" : "48 hours", label: fast ? "To ship" : "To pack" },
  { icon: "truck", value: "Tracked courier", label: "Any PIN code in India" },
];

type Row = { id: string; eyebrow: string; title: string; items?: CareItem[]; notes?: string[]; left?: boolean };

function IconRow({ id, eyebrow, title, items, notes, left, children }: Row & { children?: ReactNode }) {
  const at = left ? "" : " d-center";
  return (
    <>
      <p className={`d-eyebrow${at}`}>{eyebrow}</p>
      <h2 className={`d-section-title${at}`} id={id}>
        {title}
      </h2>
      {children}
      {!!items?.length && (
        <ul className="d-care-list">
          {items.map((it, i) => {
            const inner = (
              <>
                {it.img ? (
                  <span className="d-care-icon d-care-img">
                    <SafeImg src={it.img} alt="" loading="lazy" />
                  </span>
                ) : (
                  <span className="d-care-icon">
                    <Icon name={it.icon ?? "gift"} size={22} />
                  </span>
                )}
                <span className="d-care-label">
                  {it.value && <strong>{it.value}</strong>}
                  {it.label}
                </span>
              </>
            );
            return <li key={it.label + i}>{it.href ? <Link href={it.href} style={{ display: "contents" }}>{inner}</Link> : inner}</li>;
          })}
        </ul>
      )}
      {notes?.map((n) => (
        <p key={n} className="d-care-note">
          {n}
        </p>
      ))}
    </>
  );
}

/** A row of round icons with a short line under each. `left` puts its heading on the left, as on a product page. */
export function Care({ notes, ...row }: Row & { items: CareItem[] }) {
  return (
    <section className="d-care" aria-labelledby={row.id}>
      <div className="d-care-inner">
        <IconRow {...row} notes={notes?.length ? [notes.join(" ")] : undefined} />
      </div>
    </section>
  );
}

/**
 * The questions shoppers ask before buying. "Can I change what is inside?" only
 * where there is something to change: a pack, with its "Customise this pack"
 * button. Cash on Delivery only while checkout offers it.
 */
export function Faq({ fast, customise }: { fast?: boolean; customise?: boolean } = {}) {
  const list: [string, string][] = [
    ...(customise ? [["Can I change what is inside?", "Yes. Tap “Customise this pack” and swap anything for what is in stock."] as [string, string]] : []),
    fast ? ["How soon does it ship?", "Bottles ship in 24 hours, tracked to your door."] : ["Is it ready in time?", "Packed in 48 hours as standard. Ask on WhatsApp for a 24 h rush when stock allows."],
    ["How is it delivered?", "By tracked courier to any PIN code in India. Enter your PIN above to see the price and date."],
    ...(COD_ON ? [["Can I pay on delivery?", "Yes. Choose Cash on Delivery at checkout and pay the courier when it arrives. Any charge for it shows before you place the order."] as [string, string]] : []),
    ["How do I track my order?", "We send your tracking link on WhatsApp once the order leaves us."],
    ["What if it arrives damaged?", `Tell us within ${POLICY.reportHours} hours on WhatsApp or by email, with your order number and a photo. We collect it for free, then replace it or refund you.`],
  ];
  return (
    <section className="d-faq" aria-labelledby="h-faq">
      <div className="d-care-inner">
        <p className="d-eyebrow">Questions</p>
        <h2 className="d-section-title" id="h-faq">
          Good to know
        </h2>
        <div className="d-faq-list">
          {list.map(([q, a]) => (
            <details key={q} className="d-faq-item">
              <summary>
                {q}
                <Icon name="chevD" size={18} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * Reviews on a gift pack. Customers review the products inside a pack, each on
 * its own page, so this lists what's inside with its real rating and links to
 * that product's reviews. Nothing here is made up.
 */
export function PackReviews({ name, items }: { name: string; items: { sku: string; name: string; rating?: { average: number; count: number } | null }[] }) {
  return (
    <section className="d-reviews" id="reviews" aria-labelledby="h-rev">
      <div className="d-reviews-inner">
        <p className="d-eyebrow">Reviews</p>
        <h2 className="rv-title" id="h-rev">
          What buyers say about what&apos;s in {name}
        </h2>
        <p className="d-rev-note">Each item in this pack is reviewed on its own page. After your order arrives, you can review every item from its page or from My orders.</p>
        <ul className="rv-pack-list">
          {items.map((it) => (
            <li key={it.sku}>
              <Link className="rv-pack-row" href={`${productHref(it.sku)}#reviews`}>
                <span className="rv-pack-name">{it.name}</span>
                {it.rating && it.rating.count > 0 ? (
                  <span className="rv-pack-score">
                    <Stars value={it.rating.average} size={14} label={`Rated ${it.rating.average.toFixed(1)} out of 5`} />
                    <span>
                      {it.rating.average.toFixed(1)} ({it.rating.count})
                    </span>
                  </span>
                ) : (
                  <span className="rv-pack-score rv-pack-none">No reviews yet</span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function Related({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="d-related" aria-labelledby="h-more">
      <div className="d-related-inner">
        <div className="d-sec-head">
          <div>
            <p className="d-eyebrow">Keep exploring</p>
            <h2 id="h-more">{title}</h2>
          </div>
        </div>
        <div className="d-grid-4">{children}</div>
      </div>
    </section>
  );
}
