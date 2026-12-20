import { createHash, timingSafeEqual } from "node:crypto";

const MIN_KEY_LENGTH = 32;
const hash = (s: string) => createHash("sha256").update(s).digest();

/**
 * True when a call carries the shared server-to-server key (ADMIN_API_KEY
 * here, STOREFRONT_API_KEY on the admin). Fails closed without a key, or with
 * a short one. Hashes first so the comparison takes the same time whatever
 * the length.
 */
export function isAdminCall(given: string | null, env: Record<string, string | undefined> = process.env) {
  const expected = env.ADMIN_API_KEY ?? "";
  if (expected.length < MIN_KEY_LENGTH || !given) return false;
  return timingSafeEqual(hash(given), hash(expected));
}
