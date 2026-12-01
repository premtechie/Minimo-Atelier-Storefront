"use client";

/*
 * Website sign-in codes through MSG91's OTP Widget, used when the admin's
 * provider is "msg91". Our own sheet stays as it is; MSG91's script (loaded
 * only when a shopper starts signing in) sends, resends and checks the code,
 * and on success hands us an access token. Our server has the admin confirm
 * that token with MSG91 before signing the shopper in, so a token made up in
 * the browser gets nowhere. The widget ID and token are public by design.
 */

type Cb = (data: unknown) => void;
type Msg91Window = Window & {
  initSendOTP?: (c: Record<string, unknown>) => void;
  sendOtp?: (identifier: string, ok?: Cb, fail?: Cb) => void;
  retryOtp?: (channel: string | null, ok?: Cb, fail?: Cb) => void;
  verifyOtp?: (otp: string, ok?: Cb, fail?: Cb) => void;
};

const SCRIPTS = ["https://verify.msg91.com/otp-provider.js", "https://verify.phone91.com/otp-provider.js"];
let ready: Promise<void> | null = null;
let readyFor = "";

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.async = true;
    s.onload = () => resolve();
    s.onerror = () => (s.remove(), reject(new Error("load failed")));
    document.head.appendChild(s);
  });
}

/** Loads MSG91's script once and sets the widget up with its methods exposed (no MSG91 popup). */
export function initMsg91(widgetId: string, tokenAuth: string): Promise<void> {
  const key = `${widgetId}:${tokenAuth}`;
  if (ready && readyFor === key) return ready;
  readyFor = key;
  ready = (async () => {
    const w = window as Msg91Window;
    if (typeof w.initSendOTP !== "function") {
      let loaded = false;
      for (const src of SCRIPTS) {
        try {
          await loadScript(src);
          loaded = true;
          break;
        } catch {
          // try the next mirror
        }
      }
      if (!loaded || typeof w.initSendOTP !== "function") throw new Error("We couldn't load the sign-in service. Check your connection and try again.");
    }
    w.initSendOTP({ widgetId, tokenAuth, exposeMethods: true, success: () => {}, failure: () => {} });
    // The methods appear on window once the widget has its settings.
    for (let i = 0; i < 50 && typeof w.sendOtp !== "function"; i++) await new Promise((r) => setTimeout(r, 100));
    if (typeof w.sendOtp !== "function") throw new Error("The sign-in service didn't start. Please reload the page and try again.");
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** MSG91's error, in words a shopper can act on. */
function why(e: unknown, fallback: string): Error {
  const m = e && typeof e === "object" && "message" in e ? String((e as { message: unknown }).message) : typeof e === "string" ? e : "";
  if (/block|limit|too many|throttl/i.test(m)) return new Error("Too many tries from here. Please wait a while and try again.");
  if (/invalid|incorrect|mismatch|wrong/i.test(m) && /otp|code/i.test(m)) return new Error("That code isn't right. Check the SMS and try again.");
  if (/expire/i.test(m)) return new Error("This code has expired. Ask for a new one.");
  return new Error(fallback);
}

function call(method: "sendOtp" | "retryOtp" | "verifyOtp", arg: string | null, fallback: string): Promise<unknown> {
  const w = window as Msg91Window;
  return new Promise((resolve, reject) => {
    const fn = w[method] as ((a: string | null, ok: Cb, fail: Cb) => void) | undefined;
    if (typeof fn !== "function") return reject(new Error("The sign-in service didn't start. Please reload the page and try again."));
    fn(arg, resolve, (e) => reject(why(e, fallback)));
  });
}

/** Sends a code by SMS to a 10-digit Indian mobile. */
export const msg91Send = (phone: string) => call("sendOtp", `91${phone}`, "We couldn't send the code just now. Please try again in a minute.").then(() => undefined);
/** Sends the code again. */
export const msg91Resend = () => call("retryOtp", null, "We couldn't resend the code just now. Please try again in a minute.").then(() => undefined);

/** Checks the code with MSG91; resolves to the access token our server confirms. */
export async function msg91Verify(code: string): Promise<string> {
  const data = await call("verifyOtp", code, "That code isn't right. Check the SMS and try again.");
  const token = data && typeof data === "object" && "message" in data ? String((data as { message: unknown }).message) : "";
  if (token.length < 16) throw new Error("We couldn't confirm that code. Ask for a new one and try again.");
  return token;
}
