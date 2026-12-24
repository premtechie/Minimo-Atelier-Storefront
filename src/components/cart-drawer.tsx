"use client";

/*
 * Checkout from anywhere, and the cart panel.
 *
 * - The panel slides in from the right (full width on phones) whenever
 *   something is added or the cart button is pressed: free-delivery progress,
 *   the lines with steppers, a coupon, "Pairs well with", the bill, and a
 *   Checkout button that stays in view.
 * - useCheckout().start opens Razorpay over the page the shopper is on. Buy
 *   Now uses it straight from the product page; the panel's Checkout too. On
 *   phones Razorpay's own full page opens instead (see lib/pay.ts) and comes
 *   back to /cart to finish.
 *
 * The panel's contents (cart-panel.tsx) load on first use, so pages stay light.
 */

import dynamic from "next/dynamic";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { track } from "@/lib/analytics";
import { cartTotals, checkoutTry, magicLines, type AddOn, type CartLine, type CheckoutTry } from "@/lib/cart";
import { metaInitiateCheckout, metaPurchase } from "@/lib/meta-pixel";
import { newToken, rememberOrder, type SavedOrder } from "@/lib/orders";
import { MAGIC_PAY, payMagic } from "@/lib/pay";
import { useAccount } from "./account-provider";
import { useShop } from "./shop-provider";

const CartPanel = dynamic(() => import("./cart-panel").then((m) => m.CartPanel), { ssr: false });
const OrderPlaced = dynamic(() => import("./orders-view").then((m) => m.OrderPlaced), { ssr: false });

type Checkout = {
  /** Razorpay is being opened, or is open. */
  starting: boolean;
  /** Pays for the whole cart, with a coupon the panel applied. */
  start: (lines: CartLine[], coupon?: string) => Promise<void>;
  /** Buy Now: pays for this one line only. The rest of the cart is neither charged nor changed. */
  buyOnly: (line: CartLine) => Promise<void>;
  /** The add-ons that suit the product being looked at, offered first in the panel. */
  suggest: (pairs: AddOn[]) => void;
};

const Ctx = createContext<Checkout | null>(null);

export function useCheckout() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCheckout outside CheckoutProvider");
  return v;
}

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const { cart, add, clear, replace, toast, panel, setPanel } = useShop();
  const { account, openSignIn } = useAccount();
  const router = useRouter();
  const path = usePathname();
  const [starting, setStarting] = useState(false);
  const [placed, setPlaced] = useState<SavedOrder | null>(null);
  const [suggested, setSuggested] = useState<AddOn[]>([]);
  // The panel is only fetched once the shopper opens it.
  const [used, setUsed] = useState(false);
  if (panel && !used) setUsed(true);
  const busy = useRef(false);
  // Pressing the button again for the same things reuses the same try.
  const last = useRef<CheckoutTry | null>(null);
  // The cart as it is when a payment finishes, not as it was when it started.
  const held = useRef(cart);
  useEffect(() => {
    held.current = cart;
  }, [cart]);

  // The panel belongs to the page it was opened on.
  useEffect(() => setPanel(false), [path, setPanel]);

  // The browser's back button from Razorpay's full page can restore this page still "Processing".
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      busy.current = false;
      setStarting(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const run = useCallback(
    async (lines: CartLine[], only: boolean, coupon?: string) => {
      if (busy.current || !lines.length) return;
      // The cart page has the shop's own checkout, for when Magic Checkout is
      // off. It pays for the whole cart, so Buy Now goes straight on only when
      // its product is all there is; otherwise the shopper sees the cart first.
      const ownCheckout = () => {
        const others = only && held.current.some((l) => l.key !== lines[0].key);
        if (only && !held.current.some((l) => l.key === lines[0].key)) add(lines[0], true);
        router.push(others ? "/cart" : "/cart?buy=1");
      };
      if (!MAGIC_PAY) return ownCheckout();
      busy.current = true;
      setStarting(true);
      metaInitiateCheckout(cartTotals(lines).total, lines.length);
      track("checkout_started", { checkout: "magic" });
      const attempt = checkoutTry(last.current, lines, newToken);
      last.current = attempt;
      let leaving = false;
      try {
        const r = await payMagic({
          token: attempt.token,
          lines: magicLines(lines),
          coupon,
          prefill: account ? { phone: account.phone, name: account.name, email: account.email } : undefined,
        });
        if (r.state === "redirected") leaving = true;
        else if (r.state === "off") ownCheckout();
        else if (r.state === "sign_in") {
          setPanel(false);
          openSignIn({ reason: "checkout" });
        } else if (r.state === "error" && !r.opened) {
          // Mostly stock that has just run out: the cart page says which piece.
          toast(r.message);
          if (!only) router.push("/cart");
        } else if (r.state === "error") {
          track("payment_failed");
          toast(r.message, { href: "/orders", label: "Your orders" });
        } else if (r.state === "refunded") {
          last.current = null;
          track("payment_refunded");
          toast(r.message);
        } else if (r.state === "paid") {
          const saved: SavedOrder = { number: r.order.number, token: attempt.token, at: Date.now(), images: lines.map((l) => l.image), order: r.order };
          last.current = null;
          rememberOrder(saved);
          track("order_placed", { delivery: r.order.delivery });
          track("order_paid");
          metaPurchase(r.order.number, r.order.total, lines.length);
          if (only) replace(held.current.filter((l) => l.key !== lines[0].key));
          else clear();
          setPanel(false);
          setPlaced(saved);
        }
      } finally {
        if (!leaving) {
          busy.current = false;
          setStarting(false);
        }
      }
    },
    [account, add, clear, openSignIn, replace, router, setPanel, toast],
  );
  const start = useCallback((lines: CartLine[], coupon?: string) => run(lines, false, coupon), [run]);
  const buyOnly = useCallback((line: CartLine) => run([line], true), [run]);

  const value = useMemo<Checkout>(() => ({ starting, start, buyOnly, suggest: setSuggested }), [starting, start, buyOnly]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {starting && <div className="cd-dim" aria-hidden="true" />}
      {used && <CartPanel open={panel} onClose={() => setPanel(false)} suggested={suggested} />}
      {placed && <OrderPlaced saved={placed} onClose={() => setPlaced(null)} />}
    </Ctx.Provider>
  );
}
