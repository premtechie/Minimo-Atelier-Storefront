import { describe, expect, it } from "vitest";
import { addLine, addOnLine, cartTotals, checkoutTry, freeDelivery, magicLines, offerFor, type AddOn, type CartLine } from "@/lib/cart";
import { magicPrefill } from "@/lib/pay";

const addOn = (o: Partial<AddOn>): AddOn => ({ sku: "BOTT-007", name: "Sipper", price: 399, mrp: 499, img: "/a.webp", href: "/product/bott-007", cap: null, bulk: false, option: null, choices: [], ...o });
const COLOURS = { option: "Colour", choices: [{ name: "Pink", img: "/p.webp" }, { name: "Blue", img: null }] };

describe("cart panel", () => {
  it("adds an add-on in the colour picked, with that colour's photo", () => {
    expect(addOnLine(addOn(COLOURS), "Pink")).toMatchObject({ detail: "Colour: Pink", image: "/p.webp", qty: 1, bulk: false });
    expect(addOnLine(addOn(COLOURS), "Blue")).toMatchObject({ detail: "Colour: Blue", image: "/a.webp" });
    // None picked: the first in stock, so the shop always knows which to pack.
    expect(addOnLine(addOn(COLOURS)).detail).toBe("Colour: Pink");
    expect(addOnLine(addOn({}))).not.toHaveProperty("detail");
  });

  it("keeps two colours of one product as two lines, and the same colour as one", () => {
    const cart = [addOnLine(addOn(COLOURS), "Pink"), addOnLine(addOn(COLOURS), "Blue"), addOnLine(addOn(COLOURS), "Pink")].reduce(addLine, [] as CartLine[]);
    expect(cart.map((l) => [l.detail, l.qty])).toEqual([["Colour: Pink", 2], ["Colour: Blue", 1]]);
  });

  it("tells Magic Checkout which colour was picked", () => {
    expect(magicLines([addOnLine(addOn(COLOURS), "Blue")])[0]).toMatchObject({ name: "Sipper", detail: "Colour: Blue", bulk: false });
  });

  it("an added single gift still counts towards free delivery", () => {
    const cart = [addOnLine(addOn({ sku: "A", price: 700 })), addOnLine(addOn({ sku: "B", price: 400 }))];
    expect(freeDelivery(cart, cartTotals(cart).total, 999).reached).toBe(true);
  });

  it("offers nothing already in the cart or sold out, and nothing twice", () => {
    const cart = [addOnLine(addOn({ sku: "A" }))];
    const pool = [addOn({ sku: "A" }), addOn({ sku: "B" }), addOn({ sku: "B" }), addOn({ sku: "C", cap: 0 }), addOn({ sku: "D" })];
    expect(offerFor(cart, pool).map((x) => x.sku)).toEqual(["B", "D"]);
  });

  it("doesn't offer a cart of single gifts something that would end its free delivery", () => {
    const pool = [addOn({ sku: "BAG", bulk: true }), addOn({ sku: "HAMPER", hamper: true }), addOn({ sku: "B" })];
    expect(offerFor([addOnLine(addOn({ sku: "A" }))], pool).map((x) => x.sku)).toEqual(["B"]);
    expect(offerFor([addOnLine(addOn({ sku: "A", bulk: true }))], pool).map((x) => x.sku)).toEqual(["BAG", "HAMPER", "B"]);
  });

  it("carries the panel's coupon to Razorpay", () => {
    expect(magicPrefill(undefined, "SAVE10")).toEqual({ coupon_code: "SAVE10" });
    expect(magicPrefill()).toEqual({});
  });

  it("only reuses a checkout try for exactly the same things", () => {
    let n = 0;
    const make = () => `t${++n}`;
    const pink = addOnLine(addOn(COLOURS), "Pink");
    const first = checkoutTry(null, [pink], make);
    expect(checkoutTry(first, [{ ...pink, key: "other", image: null }], make)).toBe(first);
    // Same price each time: only the secret tells the admin these are different.
    expect(checkoutTry(first, [addOnLine(addOn(COLOURS), "Blue")], make).token).not.toBe(first.token);
    expect(checkoutTry(first, [addOnLine(addOn({ sku: "BOTT-008", ...COLOURS }), "Pink")], make).token).not.toBe(first.token);
    expect(checkoutTry(first, [pink], make, "Happy birthday").token).not.toBe(first.token);
  });
});
