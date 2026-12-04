import { describe, expect, it } from "vitest";
import { pixelId } from "@/lib/meta-pixel";

describe("pixelId", () => {
  it("runs on the live and preview sites", () => {
    expect(pixelId("2159416854964692", "production")).toBe("2159416854964692");
    expect(pixelId("2159416854964692", "preview")).toBe("2159416854964692");
  });
  it("stays off in local runs and tests", () => {
    expect(pixelId("2159416854964692", "development")).toBe("");
    expect(pixelId("2159416854964692", "")).toBe("");
  });
  it("ignores an ID that isn't a pixel ID", () => {
    expect(pixelId("abc", "production")).toBe("");
    expect(pixelId("", "production")).toBe("");
  });
});
