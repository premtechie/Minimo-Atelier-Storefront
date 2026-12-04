import { describe, expect, it } from "vitest";
import { borrowPhotos, buildCatalogue } from "@/lib/store";

const prod = (sku: string, photo_version: number | null) => ({ sku, photo_version }) as never;

describe("preview photo fallback", () => {
  it("uses the live site's photo only where the product has none and the live site has one", async () => {
    const base = buildCatalogue(null);
    const a = { ...base, products: [] as never[] };
    const store = { ...a, products: [prod("A-1", 5), prod("B-2", null), prod("C-3", null)].map((p: { sku: string; photo_version: number | null }) => ({ sku: p.sku, photoUrl: p.photo_version ? "/img/a-1?v=5" : null, availability: "in_stock" })) } as never;
    const out = await borrowPhotos(store, "https://live.example", async (skus) => skus.filter((s) => s === "B-2"));
    expect(out.bySku.get("A-1")?.photoUrl).toBe("/img/a-1?v=5");
    expect(out.bySku.get("B-2")?.photoUrl).toBe("https://live.example/img/b-2");
    expect(out.bySku.get("C-3")?.photoUrl).toBeNull();
    expect(out.live).toHaveLength(3);
  });
});
