/*
 * Holds the page still behind a third-party sheet (Razorpay's checkout) on
 * iPhone and iPad. Safari answers a focused field inside an iframe overlay
 * by scrolling the page underneath to make room for the keyboard, so the
 * sheet's mobile-number box jumps or hides. With the body pinned in place
 * (position: fixed at the current offset) there is nothing to scroll, and
 * the scroll position comes back exactly when the sheet closes.
 *
 * Other devices are left alone: overflow: hidden is enough there.
 */

/** iPhone, iPad and iPod, including iPadOS reporting itself as a Mac. */
export function isIOS(nav: Pick<Navigator, "userAgent" | "maxTouchPoints"> = navigator): boolean {
  return /iPhone|iPad|iPod/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1);
}

/** Pins the page; call the returned function to let it go. Safe to call twice. */
export function pinPage(doc: Document = document, win: Window = window, ios = isIOS()): () => void {
  if (!ios) return () => {};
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
