/*
 * What a shopper sees between tapping Buy Now or Pay and Razorpay's window
 * being ready to use: the page behind a full-screen blur with only our logo on
 * it. Razorpay's own loading sheet (a plain white or grey box) stays hidden
 * underneath, and its window fades in once its form is there.
 */

const RZP = "https://api.razorpay.com";
export const VEIL_ID = "pay-veil";
/** Razorpay drew its window but never said its form is up: show it anyway after this long. */
const AFTER_RENDER_MS = 5000;
/** Never keep the window hidden longer than this, whatever Razorpay says. */
const MAX_MS = 20000;

/** How far along Razorpay's window is, from one of the messages it posts to the page. */
export function checkoutStage(origin: string, data: unknown): "render" | "ready" | null {
  if (origin !== RZP) return null;
  let m = data;
  if (typeof m === "string") {
    try {
      m = JSON.parse(m);
    } catch {
      return null;
    }
  }
  const e = m as { event?: unknown; data?: { event?: unknown } | null } | null;
  if (!e || typeof e !== "object") return null;
  if (e.event === "render") return "render";
  // Magic Checkout sends this as its first form goes up.
  if (e.event === "event" && e.data?.event === "mx-analytics") return "ready";
  // Something needs the shopper to see the window (or it has closed).
  if (e.event === "fault" || e.event === "failure" || e.event === "dismiss" || e.event === "hidden") return "ready";
  return null;
}

export type Veil = {
  /** Razorpay's window is opening: from here the veil goes by itself when the window is ready. */
  opening: () => void;
  /** Take the veil away now. Safe to call twice. */
  done: () => void;
};

export function showVeil(): Veil {
  document.getElementById(VEIL_ID)?.remove();
  const el = document.createElement("div");
  el.id = VEIL_ID;
  el.className = "pay-veil";
  el.setAttribute("role", "status");
  el.setAttribute("aria-label", "Opening secure payment");
  const logo = document.createElement("img");
  // The header's logo is already on the shopper's phone, so it shows at once.
  logo.src = document.querySelector<HTMLImageElement>(".m-logo img")?.currentSrc || "/brand/logo.png";
  logo.alt = "";
  el.appendChild(logo);
  document.body.appendChild(el);
  const root = document.documentElement;
  root.classList.add("is-paying");

  const timers: number[] = [];
  let over = false;
  const done = () => {
    if (over) return;
    over = true;
    window.removeEventListener("message", onMessage);
    timers.forEach((t) => window.clearTimeout(t));
    root.classList.remove("is-paying");
    el.classList.add("is-off");
    window.setTimeout(() => el.remove(), 350);
  };
  const onMessage = (e: MessageEvent) => {
    const stage = checkoutStage(e.origin, e.data);
    if (stage === "ready") done();
    else if (stage === "render") timers.push(window.setTimeout(done, AFTER_RENDER_MS));
  };
  return {
    opening: () => {
      if (over) return;
      window.addEventListener("message", onMessage);
      timers.push(window.setTimeout(done, MAX_MS));
      // Razorpay adds its window at the end of the page; stay above it.
      document.body.appendChild(el);
    },
    done,
  };
}
