"use client";

import { COD_ON } from "@/lib/cod";
import { FREE_DELIVERY_FROM } from "@/lib/merch";
import { inr } from "@/lib/format";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Icon, type IconName } from "./icon";
import { useShop } from "./shop-provider";
import { useAccount } from "./account-provider";
import { waLink } from "@/lib/whatsapp";
import { FullTour } from "./store-tour";
import { openSearch } from "./search-sheet";

type Drop = { links: [string, string][]; feat: "bottles" | "shop" };
/** The inner-page menu. `wide`: only in the top bar from 1024px; narrower screens reach it from the menu. */
export const NAV: { href: string; label: string; wide?: boolean; drop?: Drop }[] = [
  {
    href: "/c/bottles",
    label: "Bottles",
    drop: {
      links: [["All bottles & tumblers", "/c/bottles"], ["1200 ml tumblers", "/c/bottles?type=tumbler"], ["Kids sippers", "/c/bottles?type=sipper"], ["Glass", "/c/bottles?type=glass"], ["Flasks", "/c/bottles?type=flask"], ["Toppers & charms", "/c/bottles?type=topper"]],
      feat: "bottles",
    },
  },
  { href: "/c/trending", label: "Trending" },
  { href: "/c/best-sellers", label: "Best sellers" },
  {
    href: "/shop/all",
    label: "Shop",
    drop: {
      links: [["New in", "/c/new"], ["Stationery", "/c/stationery"], ["Toys", "/c/toys"], ["Hair & jewellery", "/c/hair-jewellery"], ["Bags, lunch & home", "/c/bags-home"], ["Under ₹99", "/c/under-99"]],
      feat: "shop",
    },
  },
  { href: "/shop/return-gifts", label: "Return gifts" },
  { href: "/visit-our-store", label: "Visit store", wide: true },
];

type Feat = { name: string; href: string; img: string | null };
let featCache: Promise<Record<string, Feat[]>> | null = null;
/** The drop-down pictures, fetched once on the first hover or focus. */
function useFeat(on: boolean) {
  const [feat, setFeat] = useState<Record<string, Feat[]> | null>(null);
  useEffect(() => {
    if (!on || feat) return;
    featCache ??= fetch("/api/menu")
      .then((r) => (r.ok ? r.json() : {}))
      .catch(() => ({}));
    let live = true;
    featCache.then((f) => live && setFeat(f));
    return () => {
      live = false;
    };
  }, [on, feat]);
  return feat;
}

function NavItem({ n, path }: { n: (typeof NAV)[number]; path: string }) {
  const [hot, setHot] = useState(false);
  const feat = useFeat(hot);
  const current = path === n.href.split("?")[0] || (n.label === "Shop" && (path.startsWith("/shop/all") || (path.startsWith("/c/") && !/^\/c\/(bottles|trending|best-sellers)/.test(path)))) || (n.label === "Bottles" && path.startsWith("/c/bottles"));
  if (!n.drop)
    return (
      <Link href={n.href} className={n.wide ? "m-nav-wide" : undefined} aria-current={current ? "page" : undefined}>
        {n.label}
      </Link>
    );
  const d = n.drop;
  const pics = feat?.[d.feat] ?? [];
  return (
    <div
      className="m-nav-dd"
      onPointerEnter={() => setHot(true)}
      onFocus={() => setHot(true)}
      onKeyDown={(e) => e.key === "Escape" && (document.activeElement as HTMLElement | null)?.blur()}
    >
      <Link href={n.href} aria-current={current ? "page" : undefined} aria-haspopup="true">
        {n.label}
        <svg className="m-nav-caret" viewBox="0 0 10 6" width="9" height="6" aria-hidden="true">
          <path d="M0 0h10L5 6z" fill="currentColor" />
        </svg>
      </Link>
      <div className="m-mega" role="menu">
        <ul>
          {d.links.map(([label, href]) => (
            <li key={href}>
              <Link href={href} role="menuitem">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="m-mega-feat">
          {pics.map((f) => (
            <Link key={f.href} href={f.href} role="menuitem">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.img && <img src={f.img} alt="" loading="lazy" decoding="async" />}
              <span>{f.name}</span>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

const PILLS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "All", icon: "grid" },
  { href: "/shop/return-gifts", label: "Return gifts", icon: "gift" },
  { href: "/build", label: "Build your own", icon: "wand" },
  { href: "/search?q=bottle", label: "Bottles", icon: "bottle" },
  { href: "/for-her", label: "For her", icon: "earring" },
  { href: "/jewellery", label: "Jewellery", icon: "gem" },
  { href: "/for-him", label: "For him", icon: "watch" },
];

const MENU: { href: string; label: string }[] = [
  { href: "/shop/return-gifts", label: "Shop all" },
  { href: "/c/bottles", label: "Bottles & tumblers" },
  { href: "/c/trending", label: "Trending" },
  { href: "/c/best-sellers", label: "Best sellers" },
  { href: "/c/new", label: "New in" },
  { href: "/build", label: "Build your own" },
  { href: "/shop/kids", label: "Kids' favourites" },
  { href: "/for-her", label: "For her" },
  { href: "/jewellery", label: "Jewellery" },
  { href: "/for-him", label: "For him" },
  { href: "/bulk-orders", label: "Bulk & school orders" },
  { href: "/visit-our-store", label: "Visit our store" },
];

/** Account links sit under the categories in small type, as on Bluebee, so they don't read as more aisles. */
const MENU_SMALL: { href: string; label: string; icon: IconName }[] = [
  { href: "/orders", label: "My orders", icon: "box" },
  { href: "/wishlist", label: "Wishlist", icon: "heart" },
  { href: "/cart", label: "Cart", icon: "bag" },
];

/**
 * The person button, as on Bluebee: signed out it opens the sign-in sheet;
 * signed in it is a filled circle with the first letter and goes to the account.
 */
export function AccountButton({ className = "" }: { className?: string }) {
  const { status, account, required, openSignIn } = useAccount();
  if (status === "signed_in" && account) {
    const letter = (account.first_name || account.name || "").slice(0, 1).toUpperCase();
    return (
      <Link href="/account" className={className} aria-label={account.first_name ? `Account, ${account.name}` : "Account"} title="Your account">
        {letter ? <span className="a-avatar">{letter}</span> : <Icon name="user" size={20} />}
      </Link>
    );
  }
  if (status !== "loading" && !required)
    return (
      <Link href="/orders" className={className} aria-label="My orders" title="My orders">
        <Icon name="user" size={20} />
      </Link>
    );
  return (
    <button type="button" className={className} aria-label="Sign in" title="Sign in" onClick={() => openSignIn({ reason: "account" })}>
      <Icon name="user" size={20} />
    </button>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={`m-logo ${className ?? ""}`} aria-label="Minimo Atelier, home">
      <Image src="/brand/logo.png" alt="" width={240} height={112} priority />
    </Link>
  );
}

function CartButton({ className = "m-iconbtn" }: { className?: string }) {
  const { count, ready, setPanel } = useShop();
  const path = usePathname();
  return (
    // A plain click slides the cart panel in; on the cart page itself, or in a new tab, it is a link.
    <Link
      href="/cart"
      className={className}
      onClick={(e) => {
        if (path === "/cart" || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        setPanel(true);
      }}
      aria-label={`Cart${ready && count ? `, ${count} items` : ""}`}>
      <Icon name="bag" size={20} />
      {ready && count > 0 && (
        <span className="m-dot" key={count}>
          {count}
        </span>
      )}
    </Link>
  );
}
function WishButton({ className = "m-iconbtn" }: { className?: string }) {
  const { wish, ready } = useShop();
  return (
    <Link href="/wishlist" className={className} aria-label={`Wishlist${ready && wish.size ? `, ${wish.size} saved` : ""}`}>
      <Icon name="heart" size={20} />
      {ready && wish.size > 0 && (
        <span className="m-dot" key={wish.size}>
          {wish.size}
        </span>
      )}
    </Link>
  );
}

const noop = () => () => {};

/** The design's slide-in menu (fullmenu mm-mnav), portalled so no header layer clips it. */
function Menu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.documentElement.classList.add("m-lock");
    box.current?.querySelector<HTMLElement>("button")?.focus({ preventScroll: true });
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("m-lock");
    };
  }, [open, onClose]);
  if (!mounted) return null;
  return createPortal(
    <div ref={box} className={`e-fullmenu d-mnav ${open ? "open" : ""}`} role="dialog" aria-modal="true" aria-label="Menu" inert={!open}>
      <div className="d-mnav-top">
        <Link className="d-hdr-logo" href="/" onClick={onClose} aria-label="Minimo Atelier, home">
          <Image src="/brand/logo.png" alt="Minimo Atelier" width={480} height={265} />
        </Link>
        <button className="d-sheet-close" onClick={onClose} aria-label="Close menu">
          <Icon name="x" size={18} />
        </button>
      </div>
      <nav className="d-mnav-links" aria-label="Menu">
        {MENU.map((m) => (
          <Link key={m.href} href={m.href} onClick={onClose}>
            {m.label}
            <Icon name="chevR" size={18} />
          </Link>
        ))}
      </nav>
      <nav className="d-mnav-small" aria-label="Your account">
        <MenuAccount onClose={onClose} />
        {MENU_SMALL.map((m) => (
          <Link key={m.href} href={m.href} onClick={onClose}>
            <Icon name={m.icon} size={16} />
            {m.label}
          </Link>
        ))}
      </nav>
      <div className="d-mnav-foot">
        <a className="d-mnav-wa" data-wa-source="Menu: WhatsApp" href={waLink()} target="_blank" rel="noopener">
          <Icon name="wa" size={18} /> WhatsApp us
        </a>
        <span>Inside Honer Vivantis, Hyderabad</span>
      </div>
    </div>,
    document.body,
  );
}

function MenuAccount({ onClose }: { onClose: () => void }) {
  const { status, account, required, openSignIn } = useAccount();
  if (status === "signed_in" && account)
    return (
      <Link href="/account" onClick={onClose}>
        <Icon name="user" size={16} />
        {account.first_name ? `Hi, ${account.first_name}` : "My account"}
      </Link>
    );
  if (!required) return null;
  return (
    <button type="button" className="d-mnav-signin" onClick={() => (onClose(), openSignIn({ reason: "account" }))}>
      <Icon name="user" size={16} />
      Sign in
    </button>
  );
}

/**
 * The home page's search bar, under the category pills: it looks like a field
 * and opens the search sheet (results as you type). Without script it is a
 * plain link to the search page.
 */
function HomeSearch() {
  return (
    <div className="m-hsearch">
      <Link
        href="/search"
        className="m-hsearch-bar"
        aria-label="Search products"
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey) return;
          e.preventDefault();
          openSearch();
        }}
      >
        <Icon name="search" size={18} />
        <span className="m-hsearch-text">
          Search <span className="m-hsearch-more">unicorns, bottles, hair clips, earrings…</span>
          <span className="m-hsearch-less">gifts, themes, budgets…</span>
        </span>
        <kbd aria-hidden="true">/</kbd>
      </Link>
    </div>
  );
}

/** Home: menu (phones) and store on the left, centred logo, cart and account on the right, then the floating pill switcher. */
export function HomeHeader() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [tour, setTour] = useState(false);
  return (
    <header className="m-hhome">
      <div className="m-hhome-row">
        <div className="m-hhome-left">
          <button className="m-iconbtn m-iconbtn--card m-only-phone" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <Icon name="menu" size={20} />
          </button>
          <Link
            href="/visit-our-store"
            className="m-iconbtn m-iconbtn--card"
            aria-label="Visit our store"
            title="Take a tour of our store"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey) return;
              e.preventDefault();
              setTour(true);
            }}
          >
            <Icon name="store" size={20} />
          </Link>
        </div>
        <Logo className="m-logo--home" />
        <div className="m-hhome-right">
          <WishButton className="m-iconbtn m-iconbtn--card m-only-desk" />
          <CartButton className="m-iconbtn m-iconbtn--card" />
          <AccountButton className="m-iconbtn m-iconbtn--card" />
        </div>
      </div>
      <nav className="m-pills" aria-label="Categories">
        {PILLS.map((p, i) => (
          <Link key={p.href} href={p.href} className={`m-pill ${i === 0 ? "is-on" : ""}`} aria-label={p.label} title={p.label}>
            <Icon name={p.icon} size={18} />
            {i === 0 && <span>{p.label}</span>}
          </Link>
        ))}
      </nav>
      <HomeSearch />
      <Menu open={open} onClose={() => setOpen(false)} />
      {tour && <FullTour onClose={() => setTour(false)} onDetails={() => router.push("/visit-our-store")} />}
    </header>
  );
}

/** What the cocoa strip under the inner header says, in turn. */
const STRIP: { lead: string; rest: string; sub: string }[] = [
  { lead: "Free delivery", rest: "", sub: `On orders from ${inr(FREE_DELIVERY_FROM)}` },
  ...(COD_ON ? [{ lead: "Cash on Delivery", rest: "available", sub: "Pay when it arrives" }] : [{ lead: "Packed in 48 hours", rest: "", sub: "Delivered across India" }]),
];

/**
 * The strip takes turns between its messages every few seconds, fading the
 * next one in. Cash on Delivery shows only while checkout offers it (COD_ON).
 * It runs in the browser only, so pages stay static.
 */
function StripRotator() {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (STRIP.length < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setI((n) => (n + 1) % STRIP.length);
    }, 4000);
    return () => window.clearInterval(t);
  }, []);
  const m = STRIP[i];
  return (
    <p className={`m-strip${COD_ON ? " m-strip--cod" : ""}`} aria-live="off">
      <span className="m-strip-dot" aria-hidden="true" />
      <span className="m-strip-msg" key={i}>
        <b>{m.lead}</b>
        {m.rest && <span>{m.rest}</span>}
        <span className="m-strip-sep" aria-hidden="true">·</span>
        <span className="m-strip-sub">{m.sub}</span>
      </span>
    </p>
  );
}

/** Opens the search sheet; in a new tab it is a link. */
function SearchButton({ className }: { className: string }) {
  return (
    <Link
      href="/search"
      className={className}
      aria-label="Search"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        openSearch();
      }}
    >
      <Icon name="search" size={20} />
    </Link>
  );
}

/**
 * Inner pages: on phones the menu and search on the left, the logo in the
 * centre, and wishlist, cart and account on the right; wider screens put the
 * links in the middle and search with the other icons. Sticky, with the cocoa strip under it. */
export function InnerHeader() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  return (
    <>
      <header className="m-hin">
        <div className="m-hin-row">
          <div className="m-hin-icons m-hin-left">
            <button className="m-hin-menu" onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
              <Icon name="menu" size={22} />
            </button>
            <SearchButton className="m-hin-narrow" />
          </div>
          <Logo className="m-logo--in" />
          <nav className="m-hin-nav" aria-label="Main">
            {NAV.map((n) => (
              <NavItem key={n.href} n={n} path={path} />
            ))}
          </nav>
          <div className="m-hin-icons">
            <SearchButton className="m-hin-wide" />
            <WishButton className="" />
            <CartButton className="" />
            <AccountButton className="m-hin-acct" />
          </div>
        </div>
        <StripRotator />
        <Menu open={open} onClose={() => setOpen(false)} />
      </header>
    </>
  );
}
