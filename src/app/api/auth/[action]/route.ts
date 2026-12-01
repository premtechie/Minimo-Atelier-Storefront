import { NextResponse, type NextRequest } from "next/server";
import { callAdmin, clearSession, deviceName, passOn, sessionOf, setSession, shopperIp } from "@/lib/account-server";
import { bad, readBody, tooMany } from "@/lib/orders-server";

const NO_STORE = { "cache-control": "private, no-store" };

// GET  /api/auth/config  → whether sign-in is on (and so whether checkout needs it)
// GET  /api/auth/me      → { account } for this browser, or { account: null }
// POST /api/auth/otp     {phone}        → sends a 4-digit code
// POST /api/auth/verify  {phone, code}  → signs in; the session goes in an httpOnly cookie
//                        or, with MSG91's widget: {msg91_token} → the admin confirms it with MSG91
//                        or, with Firebase: {firebase_token} → signs in, or { needs_profile, email } the first
//                        time; then {firebase_token, first_name, last_name, phone} makes the account
// POST /api/auth/otp     {email}        → with Firebase and email_code: emails a 6-digit code
// POST /api/auth/verify  {email, code}  → the same as firebase_token, first time included
// POST /api/auth/logout                 → signs this browser out
export async function GET(req: NextRequest, ctx: RouteContext<"/api/auth/[action]">) {
  const { action } = await ctx.params;
  if (action === "config") {
    const out = await callAdmin("/auth/config");
    if (!out || out.status !== 200) return NextResponse.json({ available: false, test_mode: false, provider: "minimo", otp_digits: 4, resend_seconds: 30 }, { headers: NO_STORE });
    return NextResponse.json(out.data, { headers: NO_STORE });
  }
  if (action === "me") {
    const session = sessionOf(req);
    if (!session) return NextResponse.json({ account: null }, { headers: NO_STORE });
    const out = await callAdmin("/auth/me", { session });
    if (!out) return passOn(out);
    if (out.status === 401) return clearSession(NextResponse.json({ account: null }, { headers: NO_STORE }));
    // Each visit renews the cookie, so it lasts as long as the admin's sliding session.
    return out.status === 200 ? setSession(passOn(out), session, req) : passOn(out);
  }
  return NextResponse.json({ error: { code: "not_found", message: "Not found." } }, { status: 404 });
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/auth/[action]">) {
  const { action } = await ctx.params;
  if (action === "logout") {
    const session = sessionOf(req);
    if (session) await callAdmin("/auth/logout", { session });
    return clearSession(NextResponse.json({ ok: true }, { headers: NO_STORE }));
  }
  if (action !== "otp" && action !== "verify") return NextResponse.json({ error: { code: "not_found", message: "Not found." } }, { status: 404 });
  if (tooMany(req, action === "otp" ? 10 : 30, 10 * 60_000, action)) return NextResponse.json({ error: { code: "slow_down", message: "Too many tries from here. Please wait a few minutes." } }, { status: 429 });
  const b = await readBody(req);
  if (!b) return bad();
  if (action === "otp") return passOn(await callAdmin("/auth/otp", typeof b.email === "string" ? { email: b.email.slice(0, 254) } : { phone: String(b.phone ?? ""), ip: shopperIp(req) }));
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
  const profile = { phone: str(b.phone, 20), first_name: str(b.first_name, 40), last_name: str(b.last_name, 40) };
  const proof =
    typeof b.msg91_token === "string"
      ? { msg91_token: b.msg91_token.slice(0, 4096) }
      : typeof b.firebase_token === "string"
      ? { firebase_token: b.firebase_token.slice(0, 4096), ...profile }
      : typeof b.email === "string"
        ? { email: b.email.slice(0, 254), code: String(b.code ?? "").slice(0, 12), ...profile }
        : { phone: String(b.phone ?? ""), code: String(b.code ?? "") };
  const out = await callAdmin("/auth/verify", { ...proof, device: deviceName(req.headers.get("user-agent") ?? ""), ip: shopperIp(req) });
  if (!out || out.status !== 200) return passOn(out);
  // A first Google or email sign-in: no session yet, the sheet asks for name and mobile.
  if ((out.data as { needs_profile?: boolean }).needs_profile) return NextResponse.json(out.data, { headers: NO_STORE });
  const { session, account, created } = out.data as { session: string; account: unknown; created: boolean };
  return setSession(NextResponse.json({ account, created }, { headers: NO_STORE }), session, req);
}
