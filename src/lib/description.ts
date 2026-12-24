/*
 * The shop's own product description (written in the admin), sorted into the
 * parts the product page lays out: a blank line starts a new paragraph and a
 * line starting "- " (or "• ", "* ") is a selling point. Nothing is added to
 * what the shop wrote; it is only split up.
 */

/** A selling point: `line` as the shop wrote it, and the same split into a heading and its text. */
export type Point = { line: string; title: string; text: string | null };
export type Described = {
  /** The opening line, shown large; null when it is too long to be one. */
  lead: string | null;
  intro: string[];
  points: Point[];
  /** Paragraphs after the opening that say how to look after it. */
  care: string[];
  /** Any other paragraphs. */
  more: string[];
};

const BULLET = /^[-•*]\s+/;
const CARE = /\b(hand[- ]?wash|wash|wipe|rinse|microwave|dishwasher|bleach)\b/i;
const LEAD_MAX = 110;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** "Two ways to drink: straw or spout" is a heading and its line; so is "Holds 710 ml, enough for a day out". */
export function toPoint(line: string): Point {
  const s = line.trim();
  const m = /^([^:]{3,40}):\s+(.+)$/.exec(s) ?? /^([^,]{12,40}),\s+(\S+(?:\s+\S+){3,})$/.exec(s);
  return m ? { line: s, title: m[1].trim(), text: capital(m[2].trim()) } : { line: s, title: s, text: null };
}

export function readDescription(text: string): Described {
  const out: Described = { lead: null, intro: [], points: [], care: [], more: [] };
  let opening = true;
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const bullets = lines.filter((l) => BULLET.test(l));
    const para = lines.filter((l) => !BULLET.test(l)).join(" ");
    if (para) {
      if (out.intro.length === 0) out.intro.push(para);
      else if (CARE.test(para)) out.care.push(para);
      else (opening ? out.intro : out.more).push(para);
    }
    if (bullets.length) {
      out.points.push(...bullets.map((l) => toPoint(l.replace(BULLET, ""))));
      opening = false;
    }
  }
  const first = out.intro[0];
  if (first) {
    // The first sentence, unless the paragraph is one long run-on.
    const m = /^(.+?[.!?])(?:\s+(?=[A-Z0-9"“])|$)/.exec(first);
    const s = m ? m[1] : first;
    if (s.length <= LEAD_MAX) {
      out.lead = s;
      const rest = first.slice(s.length).trim();
      out.intro = rest ? [rest, ...out.intro.slice(1)] : out.intro.slice(1);
    }
  }
  return out;
}

/** The points that get a photo beside them (those with a line of their own first, then short ones), and the rest. */
export function splitPoints(points: Point[], photos: number): { rows: Point[]; ticks: Point[] } {
  const rows = [...points.filter((p) => p.text), ...points.filter((p) => !p.text && p.title.length <= 40)].slice(0, Math.max(0, photos));
  return { rows, ticks: points.filter((p) => !rows.includes(p)) };
}
