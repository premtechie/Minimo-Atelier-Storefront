import Link from "next/link";
import { SafeImg } from "./safe-img";
import type { ReactNode } from "react";
import { Icon, type IconName } from "./icon";
import { Stars } from "./stars";
import { productHref } from "@/lib/format";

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

/**
 * The shop's own description, as written in the admin: a blank line starts a
 * new paragraph and lines starting "- " (or "• ") are bullet points.
 */
export function Description({ text }: { text: string }) {
  const blocks = text.split(/\n\s*\n/).map((b) => b.split("\n").map((l) => l.trim()).filter(Boolean)).filter((b) => b.length);
  const bullet = /^[-•*]\s+/;
  return (
    <div className="d-story-desc">
      {blocks.map((lines, i) => {
        const items = lines.filter((l) => bullet.test(l));
        if (items.length === lines.length)
          return (
            <ul key={i} className="d-story-list">
              {items.map((l, j) => (
                <li key={j}>{l.replace(bullet, "")}</li>
              ))}
            </ul>
          );
        return (
          <p key={i} className="d-story-body">
            {lines.join(" ")}
          </p>
        );
      })}
    </div>
  );
}

export function Story({ name, lede, body, description, specs, fast }: { name: string; lede: string; body: string; description?: string | null; specs: [IconName, string, string][]; fast?: boolean }) {
  return (
    <section className="d-story" aria-labelledby="h-about">
      <div className="d-story-inner">
        <div className="d-story-text">
          <p className="d-eyebrow">About {name}</p>
          <p className="d-story-lede" id="h-about">
            {lede}
          </p>
          {description ? <Description text={description} /> : <p className="d-story-body">{body}</p>}
          <ul className="d-story-points">
            {["Gift-wrapped and name-tagged by hand", "Everything comes from stock in our store", fast ? "Ships in 24–36 hours" : "Packed in 48 hours, 24 h rush when stock allows"].map((t) => (
              <li key={t}>
                <span className="d-story-tick">
                  <Icon name="check" size={12} />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
        <dl className="d-specs">
          {specs.map(([i, k, v]) => (
            <div key={k} className="d-spec">
              <dt>
                <span className="d-spec-icon">
                  <Icon name={i} size={20} />
                </span>
                {k}
              </dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export type CareItem = { label: string; icon?: IconName; img?: string; href?: string };

export function Care({ id, eyebrow, title, items }: { id: string; eyebrow: string; title: string; items: CareItem[] }) {
  return (
    <section className="d-care" aria-labelledby={id}>
      <div className="d-care-inner">
        <p className="d-eyebrow d-center">{eyebrow}</p>
        <h2 className="d-section-title d-center" id={id}>
          {title}
        </h2>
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
                <span className="d-care-label">{it.label}</span>
              </>
            );
            return <li key={it.label + i}>{it.href ? <Link href={it.href} style={{ display: "contents" }}>{inner}</Link> : inner}</li>;
          })}
        </ul>
      </div>
    </section>
  );
}

const FAQ: [string, string][] = [
  ["Can I change what is inside?", "Yes. Tap “Customise this pack” and swap anything for what is in stock."],
  ["Is it ready in time?", "Packed in 48 hours as standard. Ask on WhatsApp for a 24 h rush when stock allows."],
  ["How is it delivered?", "By tracked courier to any PIN code in India. Enter your PIN above to see the price and date."],
];

const FAQ_FAST: [string, string] = ["How soon does it ship?", "Bottles ship in 24–36 hours, tracked to your door."];

/**
 * "Can I change what is inside?" only where there is something to change: a
 * pack, with its "Customise this pack" button. Single products don't offer it.
 */
export function Faq({ fast, customise }: { fast?: boolean; customise?: boolean } = {}) {
  const list = (fast ? FAQ.map((f, i) => (i === 1 ? FAQ_FAST : f)) : FAQ).filter((_, i) => customise || i !== 0);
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
