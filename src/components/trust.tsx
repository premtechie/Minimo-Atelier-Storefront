import Link from "next/link";
import { Icon, type IconName } from "./icon";

// Each promise opens the page that explains it.
const ITEMS: [IconName, string, string, string][] = [
  ["truck", "Delivery across India", "Tracked courier to your door", "/help/shipping"],
  ["clock", "Packed in 48 h", "24 h rush if stock allows", "/help/shipping"],
  ["tag", "Name-tagged", "Wish tag on every bag", "/build"],
  ["lock", "Order online", "Secure online payment", "/shop/return-gifts"],
];

export function Trust({ className = "" }: { className?: string }) {
  return (
    <section className={`m-trust ${className}`} aria-label="Why Minimo">
      <div className="m-trust-grid">
        {ITEMS.map(([i, t, s, href]) => (
          <Link key={t} href={href} className="m-trust-item">
            <Icon name={i} size={20} />
            <span>
              <b>{t}</b>
              <small>{s}</small>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
