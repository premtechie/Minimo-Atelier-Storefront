import { bulkRate, COMBO_RATE } from "./merch";

/*
 * The cart lives in the shopper's browser (localStorage). Each line keeps the
 * SKUs it is made of, so the cart page re-prices every line from today's admin
 * catalogue before checkout: a price stored in the browser is never trusted.
 */

export type CartPart = { sku: string; qty: number };

export type CartLine = {
  key: string;
  kind: "product" | "pack" | "build";
  name: string;
  /** Price of one unit (a piece, or one bag/hamper), as last priced. */
  price: number;
  /** Pieces, or bags/hampers (one per guest). */
  qty: number;
  image: string | null;
  /** What one unit is made of. A product line is just itself. */
  parts: CartPart[];
  /** Name on the wish tag or the message on the card. */
  note?: string;
  /** Short description, such as the bag and the pieces. */
  detail?: string;
  /** For a pack, its id; for a build, the container key. */
  ref?: string;
  /** False for gifts that don't take the return-gift bulk discount (a single lamp). */
  bulk?: boolean;
  /** A gift hamper sold as one product: never earns free delivery. */
  hamper?: boolean;
  /** A ready-made return gift combo: COMBO_RATE off, on top of any bulk discount. */
  combo?: boolean;
};

export type PriceLookup = (sku: string) => { price: number; cap: number; name: string; mrp?: number | null } | undefined;

/** One unit's price from today's catalogue, or null when a part is gone. */
export function unitPrice(line: Pick<CartLine, "parts">, lookup: PriceLookup): number | null {
  let sum = 0;
  for (const p of line.parts) {
    const hit = lookup(p.sku);
    if (!hit) return null;
    sum += hit.price * p.qty;
  }
  return sum;
}

/** Bulk discount only applies to return gifts: packs, builds of many bags, or many of one piece. */
export const lineRate = (line: Pick<CartLine, "qty" | "bulk" | "combo">) => (line.combo ? COMBO_RATE : 0) + (line.bulk === false ? 0 : bulkRate(line.qty));
export const lineTotal = (line: Pick<CartLine, "price" | "qty" | "bulk" | "combo">) => line.price * line.qty * (1 - lineRate(line));

export function cartTotals(lines: CartLine[]) {
  const gross = lines.reduce((s, l) => s + l.price * l.qty, 0);
  const total = lines.reduce((s, l) => s + lineTotal(l), 0);
  return { gross, discount: gross - total, total, count: lines.length };
}

/**
 * What the lines would cost at MRP: each part at its MRP where it has a real one
 * above today's price, else at today's price. Never below the cart's gross.
 */
export function mrpGross(lines: CartLine[], lookup: PriceLookup) {
  let sum = 0;
  for (const l of lines) {
    let unit = 0;
    for (const p of l.parts) {
      const hit = lookup(p.sku);
      if (!hit) {
        unit = l.price;
        break;
      }
      unit += (hit.mrp && hit.mrp > hit.price ? hit.mrp : hit.price) * p.qty;
    }
    sum += Math.max(unit, l.price) * l.qty;
  }
  return sum;
}

/** A single gift that counts towards free delivery: not a return gift, pack, build or hamper. */
export const freeDeliveryLine = (l: Pick<CartLine, "kind" | "bulk" | "hamper">) => l.kind === "product" && l.bulk === false && !l.hamper;

/**
 * Free courier delivery: only for carts made entirely of single gifts, once
 * their total (after any bulk discount, before coupons) reaches `from`.
 * `left` is what is still needed, or null when the cart can't earn it.
 */
export function freeDelivery(lines: CartLine[], total: number, from: number) {
  const ok = lines.length > 0 && lines.every(freeDeliveryLine);
  return { ok, reached: ok && total >= from, left: ok ? Math.max(0, from - total) : null };
}

/** Pieces of each SKU the whole cart needs, to check against stock. */
export function needBySku(lines: CartLine[]) {
  const need = new Map<string, number>();
  for (const l of lines) for (const p of l.parts) need.set(p.sku, (need.get(p.sku) ?? 0) + p.qty * l.qty);
  return need;
}

/** SKUs the cart needs more of than the shop has today. */
export function shortages(lines: CartLine[], lookup: PriceLookup) {
  const out: { sku: string; name: string; need: number; have: number }[] = [];
  for (const [sku, need] of needBySku(lines)) {
    const hit = lookup(sku);
    const have = hit ? hit.cap : 0;
    if (need > have) out.push({ sku, name: hit?.name ?? sku, need, have });
  }
  return out;
}

/** Adds a line, merging with an identical one (same parts, note and variant). */
export function addLine(lines: CartLine[], line: CartLine): CartLine[] {
  const same = lines.find(
    (l) =>
      l.kind === line.kind &&
      l.ref === line.ref &&
      (l.note ?? "") === (line.note ?? "") &&
      // A product's variant ("Colour: Red") is its own line.
      (l.detail ?? "") === (line.detail ?? "") &&
      JSON.stringify(l.parts) === JSON.stringify(line.parts),
  );
  if (same) return lines.map((l) => (l === same ? { ...l, qty: l.qty + line.qty } : l));
  return [...lines, line];
}


/** A coupon the admin said can be used: its offer, so the saving follows the cart as it changes. */
export type AppliedCoupon = { code: string; percent: number; cap: number; min_bill: number };

/** The admin's own rule (its lib/coupons/rules.ts): percent of the items, to the nearest rupee, up to the cap; nothing below the minimum. */
export function couponSaving(c: AppliedCoupon | null, items: number) {
  if (!c || items < c.min_bill) return 0;
  return Math.min(items, c.cap, Math.round((items * c.percent) / 100));
}

/** "Fidget Fun" → "Fidget Fun pack", the name the order carries. */
export const lineName = (l: Pick<CartLine, "kind" | "name">) => (l.kind === "pack" && !/pack$/i.test(l.name) ? `${l.name} pack` : l.name);

/** The cart as Magic Checkout takes it. Prices are left out: the admin prices every line itself. */
export const magicLines = (lines: CartLine[]) =>
  lines.map((l) => ({
    name: lineName(l),
    qty: l.qty,
    parts: l.parts,
    note: l.note,
    // A product's detail is the colour or design picked: the shop packs from it.
    detail: l.kind === "build" || l.kind === "product" ? l.detail : undefined,
    bulk: l.bulk !== false,
    ...(l.combo ? { combo: true } : {}),
    image: l.image,
  }));

/**
 * The secret one checkout try goes by. The admin hands back the same Razorpay
 * order for a secret and amount it has seen, so a retry of the same things
 * keeps its secret, and anything else (another product or colour at the same
 * price, a changed cart) must get a new one, or the wrong things are ordered.
 */
export type CheckoutTry = { token: string; of: string };
export function checkoutTry(last: CheckoutTry | null, lines: CartLine[], make: () => string, giftNote = ""): CheckoutTry {
  const of = JSON.stringify([lines.map((l) => [l.kind, l.name, l.qty, l.parts, l.note ?? "", l.detail ?? "", l.bulk !== false, !!l.combo]), giftNote]);
  return last?.of === of ? last : { token: make(), of };
}

/** Today's price, stock and MRP of one product, as the cart panel reads them: [price, most one order can take (null: plenty), MRP or null]. */
export type StockRow = [number, number | null, number | null];
export type CartExtras = { items: Record<string, StockRow>; pairs: AddOn[] };

/** A product offered beside the cart or a product page ("Pairs well with"). */
export type AddOn = {
  sku: string;
  name: string;
  price: number;
  mrp: number | null;
  img: string;
  href: string;
  /** Most one order can take; null when plenty. */
  cap: number | null;
  /** A return-gift piece: takes the bulk discount, and doesn't count towards free delivery. */
  bulk: boolean;
  hamper?: boolean;
  /** "Colour", "Design"… when the shopper has to pick one. */
  option: string | null;
  choices: { name: string; img: string | null }[];
};

/** The cart line for an add-on, with its picked colour or design (the first in stock when none is given). */
export function addOnLine(x: AddOn, choice?: string): CartLine {
  const c = x.choices.find((o) => o.name === choice) ?? x.choices[0];
  return {
    key: `product:${x.sku}:${Date.now().toString(36)}${c ? `:${c.name}` : ""}`,
    kind: "product",
    ref: x.sku,
    name: x.name,
    price: x.price,
    qty: 1,
    image: c?.img ?? x.img,
    parts: [{ sku: x.sku, qty: 1 }],
    bulk: x.bulk,
    ...(c ? { detail: `${x.option ?? "Option"}: ${c.name}` } : {}),
    ...(x.hamper ? { hamper: true } : {}),
  };
}

/**
 * Which add-ons to offer beside this cart: nothing already in it, and while
 * the cart can earn free delivery, only pieces that keep it that way.
 */
export function offerFor(cart: CartLine[], pool: AddOn[], n = 6): AddOn[] {
  const held = new Set(cart.flatMap((l) => (l.kind === "product" ? [l.ref ?? l.parts[0]?.sku] : [])));
  const seen = new Set<string>();
  const free = pool.filter((x) => {
    if (held.has(x.sku) || seen.has(x.sku) || x.cap === 0) return false;
    seen.add(x.sku);
    return true;
  });
  const single = cart.length > 0 && cart.every(freeDeliveryLine);
  const same = single ? free.filter((x) => !x.bulk && !x.hamper) : free;
  return same.slice(0, n);
}
