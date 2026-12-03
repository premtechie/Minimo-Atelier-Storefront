import { describe, expect, it } from "vitest";
import { parseQuery, rank, score, stem } from "@/lib/search";

const items = [
  { name: "Unicorn Pencil Pack", cat: "Pencils", price: 60 },
  { name: "Butterfly Hair Claw", cat: "Hair Accessories", price: 120 },
  { name: "Hair Clip Set", cat: "Hair Accessories", price: 90 },
  { name: "Pearl Hoop Earrings", cat: "Earrings", price: 199 },
  { name: "Kids Glass Bottle", cat: "Bottles", price: 249 },
  { name: "Puzzle Keychain", cat: "Keychains", price: 49 },
  { name: "Pencil Box", cat: "Stationery", price: 150 },
  { name: "Pen Set", cat: "Stationery", price: 80 },
  { name: "Golden Pokémon Card", cat: "Toys", price: 99 },
];
const find = (q: string) => rank(items, parseQuery(q), (i) => ({ name: i.name, extra: [i.cat], price: i.price })).map((i) => i.name);

describe("search", () => {
  it("makes plurals singular", () => {
    expect(stem("clips")).toBe("clip");
    expect(stem("boxes")).toBe("box");
    expect(stem("glass")).toBe("glass");
    expect(stem("accessories")).toBe("accessory");
  });

  it("matches plurals, any word order and word starts", () => {
    expect(find("hair clips")).toEqual(["Hair Clip Set"]);
    expect(find("clip hair")).toEqual(["Hair Clip Set"]);
    expect(find("earrings")).toEqual(["Pearl Hoop Earrings"]);
    expect(find("uni")).toEqual(["Unicorn Pencil Pack"]);
    expect(find("keychains")).toEqual(["Puzzle Keychain"]);
  });

  it("forgives one typo in longer words", () => {
    expect(find("unicron")).toEqual(["Unicorn Pencil Pack"]);
    expect(find("keychian")).toEqual(["Puzzle Keychain"]);
    expect(find("botle")).toEqual(["Kids Glass Bottle"]);
  });

  it("ignores accents and symbols", () => {
    expect(find("pokemon")).toEqual(["Golden Pokémon Card"]);
  });

  it("searches the category too, but ranks name hits first", () => {
    expect(find("hair")).toEqual(["Hair Clip Set", "Butterfly Hair Claw"]);
    expect(find("stationery")).toEqual(["Pencil Box", "Pen Set"]);
  });

  it("puts a name that starts with the word first", () => {
    expect(find("pen")[0]).toBe("Pen Set");
  });

  it("reads a number as a budget", () => {
    expect(find("under 99").sort()).toEqual(["Golden Pokémon Card", "Hair Clip Set", "Pen Set", "Puzzle Keychain", "Unicorn Pencil Pack"].sort());
    expect(find("pencil ₹100")).toEqual(["Unicorn Pencil Pack"]);
  });

  it("matches nothing for an empty or unrelated query", () => {
    expect(score(parseQuery(""), { name: "Pen", price: 1 })).toBe(0);
    expect(find("zebra")).toEqual([]);
  });
});
