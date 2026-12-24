/*
 * Keeps Razorpay's checkout sheet usable while the phone keyboard is up, on
 * every phone and browser: iPhone and Android, Safari, Chrome, Samsung
 * Internet, and the Instagram and Facebook in-app browsers.
 *
 * On a phone Razorpay draws its sheet in an iframe pinned to the screen
 * (position: fixed, full height), and puts the mobile-number box at the
 * bottom of it. Most phone browsers now open the keyboard over the page
 * without shrinking it, and a pinned frame can't be scrolled, so the box ends
 * up behind the keyboard and the page underneath jumps as the browser tries
 * to reach it.
 *
 * The fix: while the sheet is open, sit it on the page instead. We place
 * Razorpay's container and frame on the page where the shopper is (position:
 * absolute, one screen tall). The page can then scroll, so when the box is
 * tapped the browser scrolls it up to just above the keyboard, as it does for
 * any field on a page. When the keyboard goes away the page goes back to the
 * sheet, so the whole sheet (its back arrow, order summary and buttons) is in
 * view again; while the keyboard is down the page is held at the top. Tested
 * in the iPhone simulator: the box stays in view on tapping, two seconds
 * later and while typing, with no jump. On close the page goes back to where
 * the shopper was.
 *
 * Only phone-sized screens (Razorpay's own phone layout, up to 450px wide)
 * get this; on bigger screens Razorpay's centred window is left alone. It all
 * runs in the shopper's browser; nothing extra is asked of the server.
 */

type Vv = Pick<VisualViewport, "height" | "addEventListener" | "removeEventListener">;
type Root = { style: Pick<CSSStyleDeclaration, "setProperty" | "removeProperty"> };
type Win = Pick<Window, "scrollY" | "scrollTo" | "innerHeight" | "addEventListener" | "removeEventListener"> & { matchMedia?: Window["matchMedia"]; visualViewport?: Vv | null };

export const SHEET_ID = "rzp-on-page";

/*
 * Razorpay sizes its container and frame with !important rules, so ours carry
 * !important and a longer selector to win. The sheet is one screen tall
 * (100vh: Razorpay keeps its content at the bottom of the frame, so a shorter
 * frame pushes its back arrow off the top) and starts where the page is
 * scrolled to, kept in --rzp-sheet-top, so it covers what the shopper sees
 * without moving the page. Moving the page first was not reliable: our pages
 * scroll smoothly, and some panels lock page scrolling while they are open.
 */
export const SHEET_CSS = `@media (max-width:450px){html body .razorpay-container{position:absolute!important;top:var(--rzp-sheet-top,0px)!important;left:0!important;right:0!important;bottom:auto!important;height:100vh!important}
html body .razorpay-container .razorpay-checkout-frame{position:absolute!important;top:0!important;height:100%!important;min-height:0!important;max-height:none!important}}`;

/** Sits Razorpay's sheet on the page for as long as it is open; call the returned function on close. Safe to call twice. */
export function holdForCheckout(doc: Document = document, win: Win = window): () => void {
  if (!win.matchMedia?.("(max-width: 450px)").matches) return () => {};
  const top = Math.max(0, Math.round(win.scrollY));
  const root = doc.documentElement as unknown as Root;
  root.style.setProperty("--rzp-sheet-top", `${top}px`);
  let style = doc.getElementById(SHEET_ID);
  if (!style) {
    style = doc.createElement("style");
    style.id = SHEET_ID;
    style.textContent = SHEET_CSS;
    doc.head.appendChild(style);
  }
  // The keyboard is up when the visible area is clearly shorter than the window.
  // While it is up the browser scrolls the number box into view; once it is
  // down the page goes straight back to the sheet, so all of it shows again.
  const vv = win.visualViewport;
  const keyboardUp = () => !!vv && vv.height < win.innerHeight * 0.85;
  const toSheet = () => {
    if (!keyboardUp() && Math.abs(win.scrollY - top) > 1) win.scrollTo({ top, left: 0, behavior: "instant" });
  };
  vv?.addEventListener("resize", toSheet);
  win.addEventListener("scroll", toSheet, { passive: true });
  let done = false;
  return () => {
    if (done) return;
    done = true;
    vv?.removeEventListener("resize", toSheet);
    win.removeEventListener("scroll", toSheet);
    doc.getElementById(SHEET_ID)?.remove();
    root.style.removeProperty("--rzp-sheet-top");
    if (Math.abs(win.scrollY - top) > 1) win.scrollTo({ top, left: 0, behavior: "instant" });
  };
}
