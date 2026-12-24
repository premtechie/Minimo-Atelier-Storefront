import { describe, expect, it } from "vitest";
import { careTips, fillTips, readDescription, splitPoints, toPoint } from "@/lib/description";

const BOTTLE = `A steel bottle for the whole day. Sip through the straw, or tilt it back.

- Holds 710 ml (about 24 oz), enough water for a full day out
- Two ways to drink: straw for easy sips, wide spout for big gulps
- Removable straw

For cold drinks only. Hand wash with warm soapy water.

Made for school bags.`;

describe("product description", () => {
  it("sorts the shop's text into opening, points, care and the rest", () => {
    const d = readDescription(BOTTLE);
    expect(d.lead).toBe("A steel bottle for the whole day.");
    expect(d.intro).toEqual(["Sip through the straw, or tilt it back."]);
    expect(d.points).toEqual([
      { line: "Holds 710 ml (about 24 oz), enough water for a full day out", title: "Holds 710 ml (about 24 oz)", text: "Enough water for a full day out" },
      { line: "Two ways to drink: straw for easy sips, wide spout for big gulps", title: "Two ways to drink", text: "Straw for easy sips, wide spout for big gulps" },
      { line: "Removable straw", title: "Removable straw", text: null },
    ]);
    expect(d.care).toEqual(["For cold drinks only. Hand wash with warm soapy water."]);
    expect(d.more).toEqual(["Made for school bags."]);
  });
  it("loses nothing when a block mixes text and bullets, or starts with bullets", () => {
    const d = readDescription("- Soft, light\n- Small\nComes in a set of two");
    expect(d.points.map((p) => p.title)).toEqual(["Soft, light", "Small"]);
    expect(d.lead).toBe("Comes in a set of two");
  });
  it("keeps a long opening as a paragraph, and decimals in one sentence", () => {
    const long = `${"word ".repeat(40).trim()}.`;
    expect(readDescription(long)).toMatchObject({ lead: null, intro: [long] });
    expect(readDescription("Holds 1.2 L of water.").lead).toBe("Holds 1.2 L of water.");
  });
  it("does not split short lists into a heading", () => {
    expect(toPoint("Pink, blue and three other colours")).toMatchObject({ title: "Pink, blue and three other colours", text: null });
  });
  it("gives photos to points with a line of their own first, and keeps every point once", () => {
    const { points } = readDescription(BOTTLE);
    const { rows, ticks } = splitPoints(points, 1);
    expect(rows.map((p) => p.title)).toEqual(["Holds 710 ml (about 24 oz)"]);
    expect(ticks).toHaveLength(2);
    const long = toPoint("Push-button lid with a cover that locks shut for carrying");
    expect(splitPoints([long], 2)).toEqual({ rows: [], ticks: [long] });
    expect(splitPoints(points, 0)).toEqual({ rows: [], ticks: points });
  });
  it("turns care words into icon tips and keeps what no tip covers", () => {
    const { tips, notes } = careTips(["For cold drinks only, not for hot tea or coffee. Hand wash the bottle, lid and straw with warm soapy water; use a straw brush for the straw. Do not microwave or freeze."]);
    expect(tips.map((t) => t.label)).toEqual(["Cold drinks only", "Wash with warm soapy water", "Not for the microwave", "Do not freeze"]);
    expect(notes).toEqual(["Use a straw brush for the straw."]);
    expect(careTips(["Dishwasher safe. Microwave safe."]).tips.map((t) => t.label)).toEqual(["Dishwasher safe", "Microwave safe"]);
    expect(careTips(["Wash hands after play."]).tips.map((t) => t.label)).toEqual(["Wash hands after use"]);
  });
  it("files a safety paragraph under care", () => {
    expect(readDescription("A toy.\n\n- Soft\n\nKeep small pieces away from very young children.").care).toHaveLength(1);
  });
  it("tops a short care row up to three, never more", () => {
    expect(fillTips(careTips(["Wipe with a dry cloth."]).tips).map((t) => t.label)).toEqual(["Wipe with a dry cloth", "Keep out of direct sun", "Handle with care"]);
    expect(fillTips(careTips(["Wash and dry in the shade. Do not freeze."]).tips)).toHaveLength(3);
  });
});
