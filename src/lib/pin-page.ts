/*
 * Keeps Razorpay's checkout sheet usable while the phone keyboard is up, on
 * every phone and browser: iPhone and Android, Safari, Chrome, Samsung
 * Internet, and the Instagram and Facebook in-app browsers.
 *
 * On a phone Razorpay draws its sheet in an iframe pinned to the full screen
 * (top 0, height 100%). Most mobile browsers now open the keyboard *over* the
 * page without shrinking it, so the bottom of that iframe, where Magic
 * Checkout puts the mobile-number box, ends up behind the keyboard. The
 * browser then scrolls the page underneath to try to show the box, which is
 * the jump shoppers see.
 *
 * Two things fix it while the sheet is open:
 *  1. pinPage holds the page still (position: fixed at its scroll offset), so
 *     there is nothing underneath to scroll; the offset comes back on close.
 *  2. fitSheet sizes Razorpay's container to the part of the screen above the
 *     keyboard (the visual viewport) and keeps it there as the keyboard opens,
 *     closes or the browser bar moves, so the sheet's own layout puts the box
 *     just above the keyboard.
 *
 * Both run in the shopper's browser only; nothing extra is asked of the server.
 */

type Win = Pick<Window, "scrollY" | "scrollTo" | "innerHeight"> & { visualViewport?: VisualViewportLike | null };
type VisualViewportLike = Pick<VisualViewport, "height" | "offsetTop" | "addEventListener" | "removeEventListener">;

/** Holds the page still at its scroll position; call the returned function to let it go. Safe to call twice. */
export function pinPage(doc: Document = document, win: Win = window): () => void {
  const body = doc.body;
  const html = doc.documentElement;
  const y = win.scrollY;
  const before = {
    position: body.style.position,
    top: body.style.top,
    left: body.style.left,
    right: body.style.right,
    width: body.style.width,
    overflow: body.style.overflow,
    htmlOverflow: html.style.overflow,
  };
  body.style.position = "fixed";
  body.style.top = `-${y}px`;
  body.style.left = "0";
  body.style.right = "0";
  body.style.width = "100%";
  body.style.overflow = "hidden";
  html.style.overflow = "hidden";
  let done = false;
  return () => {
    if (done) return;
    done = true;
    body.style.position = before.position;
    body.style.top = before.top;
    body.style.left = before.left;
    body.style.right = before.right;
    body.style.width = before.width;
    body.style.overflow = before.overflow;
    html.style.overflow = before.htmlOverflow;
    win.scrollTo(0, y);
  };
}

const FIT_ID = "rzp-fit-keyboard";

/*
 * Razorpay marks its phone layout with these classes and sizes the iframe with
 * !important rules, so ours carry !important and a longer selector to win.
 * The iframe goes from fixed (sized to the whole screen) to absolute (sized to
 * the container), and the container follows the visible area.
 */
export const FIT_CSS = `html body .razorpay-container{top:var(--rzp-vv-top,0px)!important;bottom:auto!important;height:var(--rzp-vv-h,100%)!important}
@media (max-width:450px){html body .razorpay-container .razorpay-checkout-frame.razorpay-mobile-layout{position:absolute!important;top:0!important;height:100%!important;min-height:0!important;max-height:none!important}}`;

/** Keeps Razorpay's sheet within the area above the keyboard; call the returned function to stop. Safe to call twice. */
export function fitSheet(doc: Document = document, win: Win = window): () => void {
  const vv = win.visualViewport;
  if (!vv) return () => {};
  const html = doc.documentElement;
  let style = doc.getElementById(FIT_ID);
  if (!style) {
    style = doc.createElement("style");
    style.id = FIT_ID;
    style.textContent = FIT_CSS;
    doc.head.appendChild(style);
  }
  const update = () => {
    html.style.setProperty("--rzp-vv-top", `${Math.max(0, vv.offsetTop)}px`);
    html.style.setProperty("--rzp-vv-h", `${Math.round(vv.height)}px`);
  };
  update();
  vv.addEventListener("resize", update);
  vv.addEventListener("scroll", update);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    vv.removeEventListener("resize", update);
    vv.removeEventListener("scroll", update);
    style?.remove();
    html.style.removeProperty("--rzp-vv-top");
    html.style.removeProperty("--rzp-vv-h");
  };
}

export type HoldMode = "off" | "pin" | "fit";

/*
 * On the preview site only, ?kb=off|pin|fit picks which of the above runs, so
 * the owner can compare them on a real phone (the keyboard can't be tested
 * any other way). The choice lasts for the browser tab. Production always
 * uses "fit".
 */
export function holdMode(loc: Pick<Location, "hostname" | "search"> = location, store: Pick<Storage, "getItem" | "setItem"> | null = safeSession()): HoldMode {
  if (!loc.hostname.startsWith("preview.")) return "fit";
  const asked = new URLSearchParams(loc.search).get("kb");
  if (asked === "off" || asked === "pin" || asked === "fit") {
    store?.setItem("kb", asked);
    return asked;
  }
  const kept = store?.getItem("kb");
  return kept === "off" || kept === "pin" ? kept : "fit";
}

function safeSession(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

/** Remembers a ?kb= choice as soon as a preview page opens with one. */
export function noteHoldMode(): void {
  if (typeof window !== "undefined") holdMode();
}

/** Both of the above, for as long as a Razorpay sheet is open. */
export function holdForCheckout(doc: Document = document, win: Win = window, mode: HoldMode = holdMode()): () => void {
  if (mode === "off") return () => {};
  const unpin = pinPage(doc, win);
  const unfit = mode === "fit" ? fitSheet(doc, win) : () => {};
  return () => {
    unfit();
    unpin();
  };
}
