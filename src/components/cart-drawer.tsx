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
import { cartTotals, magicLines, type AddOn, type CartLine } from "@/lib/cart";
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
  /** Pays for these lines (the whole cart), with a coupon the panel applied. */
  start: (lines: CartLine[], coupon?: string) => Promise<void>;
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
  const { clear, toast, panel, setPanel } = useShop();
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
  // One token until an order is made: pressing Checkout again reuses the same try.
  const token = useRef("");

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

  const start = useCallback(
    async (lines: CartLine[], coupon?: string) => {
      if (busy.current || !lines.length) return;
      // The cart page has the shop's own checkout, for when Magic Checkout is off.
      if (!MAGIC_PAY) return router.push("/cart?buy=1");
      busy.current = true;
      setStarting(true);
      metaInitiateCheckout(cartTotals(lines).total, lines.length);
      track("checkout_started", { checkout: "magic" });
      token.current ||= newToken();
      let leaving = false;
      try {
        const r = await payMagic({
          token: token.current,
          lines: magicLines(lines),
          coupon,
          prefill: account ? { phone: account.phone, name: account.name, email: account.email } : undefined,
        });
        if (r.state === "redirected") leaving = true;
        else if (r.state === "off") router.push("/cart?buy=1");
        else if (r.state === "sign_in") {
          setPanel(false);
          openSignIn({ reason: "checkout" });
        } else if (r.state === "error" && !r.opened) {
          // Mostly stock that has just run out: the cart page says which piece.
          toast(r.message);
          router.push("/cart");
        } else if (r.state === "error") {
          track("payment_failed");
          toast(r.message, { href: "/orders", label: "Your orders" });
        } else if (r.state === "refunded") {
          token.current = "";
          track("payment_refunded");
          toast(r.message);
        } else if (r.state === "paid") {
          const saved: SavedOrder = { number: r.order.number, token: token.current, at: Date.now(), images: lines.map((l) => l.image), order: r.order };
          token.current = "";
          rememberOrder(saved);
          track("order_placed", { delivery: r.order.delivery });
          track("order_paid");
          metaPurchase(r.order.number, r.order.total, lines.length);
          clear();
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
    [account, clear, openSignIn, router, setPanel, toast],
  );

  const value = useMemo<Checkout>(() => ({ starting, start, suggest: setSuggested }), [starting, start]);

  return (
    <Ctx.Provider value={value}>
      {children}
      {starting && <div className="cd-dim" aria-hidden="true" />}
      {used && <CartPanel open={panel} onClose={() => setPanel(false)} suggested={suggested} />}
      {placed && <OrderPlaced saved={placed} onClose={() => setPlaced(null)} />}
    </Ctx.Provider>
  );
}
