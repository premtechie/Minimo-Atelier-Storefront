import { logoDrawSvg } from "@/lib/logo-draw";

const HTML = { __html: logoDrawSvg() };

/** Our logo writing itself: what the site shows, in the page, wherever something is loading. */
export function LogoLoader({ label = "Loading" }: { label?: string }) {
  return <div className="logo-loader" role="status" aria-label={label} dangerouslySetInnerHTML={HTML} />;
}

/** The same, over the whole screen on a blur of the page: the payment window's veil (lib/checkout-veil.ts). */
export function LogoVeil({ label = "Loading", off = false }: { label?: string; off?: boolean }) {
  return <div className={`pay-veil${off ? " is-off" : ""}`} role="status" aria-label={label} dangerouslySetInnerHTML={HTML} />;
}
