import { z } from "zod";

export const CompareSite = z.enum(["amazon", "flipkart", "meesho"]);
export type CompareSite = z.infer<typeof CompareSite>;
export const PriceCheck = z.object({
  checked_on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  sites: z.array(
    z.union([
      z.object({ site: CompareSite, found: z.literal(true), price: z.number().positive(), url: z.string().url() }),
      z.object({ site: CompareSite, found: z.literal(false) }),
    ]),
  ),
});
export type PriceCheck = z.infer<typeof PriceCheck>;

/** One product exactly as the admin's GET /api/v1/storefront/catalogue sends it. */
export const ApiProduct = z.object({
  sku: z.string(),
  name: z.string(),
  category: z.string(),
  category_slug: z.string(),
  /** When the photo last changed, or null when there is none. Served at /img/{sku}. */
  photo_version: z.number().nullable(),
  /** More photos for the product page, in order, as "{id}-{version}". Served at /img/{sku}/{id}. */
  more_photos: z.array(z.string()).optional(),
  /**
   * The shop's in-hand lifestyle photos, as "{id}-{version}", served like
   * more_photos. Shown as product photos in an "In hand" gallery, never as
   * customer reviews. Missing from an older admin.
   */
  in_hand: z.array(z.string()).optional(),
  price: z.number(),
  mrp: z.number().nullable(),
  percent_off: z.number(),
  you_save: z.number(),
  availability: z.enum(["in_stock", "few_left", "out_of_stock"]),
  left: z.number().nullable(),
  /**
   * The most one order can take today (0 when sold out). Missing from an older
   * admin, when only a few left is said.
   */
  max_qty: z.number().optional(),
  material: z.string().nullable(),
  /**
   * The product description the shop wrote in the admin: a blank line starts a
   * new paragraph, a line starting "- " is a bullet. Null or missing (older
   * admin) when there is none. Kept off Product (see Store.descriptions) so
   * product cards don't carry it to the browser.
   */
  description: z.string().nullable().optional(),
  /** How much it holds, as the shop writes it ("710 ml"); null or missing when not set. */
  capacity: z.string().nullable().optional(),
  is_new: z.boolean(),
  /**
   * "Compare prices": the same item on Amazon, Flipkart and Meesho, checked by
   * hand in the admin. Missing (older admin) or null means not checked.
   */
  price_check: PriceCheck.nullable().optional(),
  /** Published customer reviews: average stars and how many; null (or missing, from an older admin) when none. */
  rating: z.object({ average: z.number(), count: z.number() }).nullable().optional(),
  /** What the variants differ by (Colour, Design, Shape or Size); null or missing when there are none. */
  variant_option: z.string().nullable().optional(),
  /**
   * The colours, designs, shapes or sizes the product comes in, in the shop's
   * order. They share the product's SKU, price and stock. photos are "{id}-{version}"
   * like more_photos, and are also listed in more_photos after the product's own.
   */
  variants: z.array(z.object({ name: z.string(), swatch: z.string().nullable(), available: z.boolean(), photos: z.array(z.string()) })).optional(),
});
export type ApiProduct = z.infer<typeof ApiProduct>;

export const ApiCategory = z.object({ name: z.string(), slug: z.string(), icon: z.string(), count: z.number() });
export type ApiCategory = z.infer<typeof ApiCategory>;

export const ApiCatalogue = z.object({ categories: z.array(ApiCategory), products: z.array(ApiProduct) });
export type ApiCatalogue = z.infer<typeof ApiCatalogue>;

export type Section = "return-gifts" | "kids" | "for-her" | "for-him" | "jewellery";
export type BuilderRole = "packaging" | "tag" | "filler" | "hero" | "none";

export type ProductVariant = { name: string; swatch: string | null; available: boolean; photoUrls: string[] };

/** A product as the storefront uses it: the admin's fields plus where it sits on the site. */
export type Product = Omit<ApiProduct, "description"> & {
  /** Absolute URL of the shop's own photo (its product shot when it has one), or null. */
  photoUrl: string | null;
  /** The product page's further photos, after the main one. */
  morePhotoUrls: string[];
  /** The further photos that belong to the product itself, not to one of its variants. */
  ownPhotoUrls: string[];
  /** The shop's in-hand lifestyle photos (see ApiProduct.in_hand). */
  inHandUrls: string[];
  /** Its variants with their photo URLs (empty when it has none). */
  variantList: ProductVariant[];
  /** Illustration used until the shop photographs it (clearly a placeholder). */
  art: string | null;
  /** Transparent cut-out for the gift studio, when one fits the category. */
  cutout: string | null;
  sections: Section[];
  role: BuilderRole;
  /** Studio tray tab. */
  tab: string | null;
  /** For-her sub filter. */
  herGroup: string | null;
};

/** variant: the design to pack, when the product comes in several (shown to the shopper). */
export type PackItem = { sku: string; qty: number; variant?: string };
export type Pack = {
  id: string;
  name: string;
  theme: string;
  blurb: string;
  art: string;
  /** Packaging SKU, the wish tag SKU, and the fillers. */
  bag: string;
  tag: string | null;
  items: PackItem[];
  /**
   * A themed return gift combo: who it is for and the price point it is built
   * to. Combos are COMBO_RATE off the items total (bag and tag included).
   */
  combo?: { for: "Boys" | "Girls"; ages: string; point: string };
};
export type ResolvedPack = Pack & {
  /** What one bag costs today: the items total, less the combo discount for a combo. */
  price: number;
  /** Sum of today's admin prices for everything inside, per guest, before any combo discount. */
  gross: number;
  parts: { product: Product; qty: number }[];
  bagProduct: Product;
  tagProduct: Product | null;
  /** How many identical packs today's stock can make. */
  canMake: number;
};
