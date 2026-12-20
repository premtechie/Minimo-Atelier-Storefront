import { describe, expect, it } from "vitest";
import { isAdminCall } from "@/lib/admin-key";

const KEY = "k".repeat(40);

describe("admin key", () => {
  it("lets the admin in with the shared key", () => {
    expect(isAdminCall(KEY, { ADMIN_API_KEY: KEY })).toBe(true);
  });

  it("refuses a missing or wrong key", () => {
    for (const k of [null, "", "wrong", KEY + "x", KEY.slice(1)]) expect(isAdminCall(k, { ADMIN_API_KEY: KEY })).toBe(false);
  });

  it("is closed when no key, or a short one, is configured", () => {
    expect(isAdminCall("", {})).toBe(false);
    expect(isAdminCall("short", { ADMIN_API_KEY: "short" })).toBe(false);
  });
});
