/*
 * The shop's own product description (written in the admin), sorted into the
 * parts the product page lays out: a blank line starts a new paragraph and a
 * line starting "- " (or "• ", "* ") is a selling point. "Size: 27 cm tall, 10 cm
 * wide", "Weight: 455 g", "Materials: steel, silicone" and "In the box: …", each
 * on its own line, are measurements. Nothing is added to what the shop wrote; it
 * is only split up.
 */

import type { IconName } from "@/components/icon";

/** A selling point: `line` as the shop wrote it, and the same split into a heading and its text. */
export type Point = { line: string; title: string; text: string | null };
export type SpecKey = "size" | "weight" | "materials" | "box";
export type Described = {
  /** The opening line, shown large; null when it is too long to be one. */
  lead: string | null;
  intro: string[];
  points: Point[];
  /** Paragraphs after the opening that say how to look after it. */
  care: string[];
  /** Any other paragraphs. */
  more: string[];
  /** The measurement lines, by what they measure. */
  specs: Partial<Record<SpecKey, string>>;
};

const BULLET = /^[-•*]\s+/;
const SPEC = /^(size|weight|materials?|in the box):\s+(.+)$/i;
const specKey = (word: string): SpecKey => (/^m/i.test(word) ? "materials" : /^i/i.test(word) ? "box" : (word.toLowerCase() as SpecKey));
const LEAD_MAX = 110;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** One thing to know about looking after it, short enough to sit under an icon. */
export type CareTip = { icon: IconName; label: string };

const NOT = /\b(not|never|avoid|no|don['’]t)\b/i;
/** What a care clause says: when it matches, its tip. A clause can hold several. */
const CARE_RULES: [RegExp, IconName, string | ((clause: string) => string)][] = [
  [/\bcold drinks only\b/i, "bottle", "Cold drinks only"],
  [/\b(wash|wipe|dry)\b.*\bhands\b/i, "hand", (c) => (/\bdry hands\b/i.test(c) ? "Use dry hands" : "Wash hands after use")],
  [/\bwash\b(?!.*\bhands\b)/i, "drop", (c) => (/\bcold water\b/i.test(c) ? "Hand wash in cold water" : /\bmachine\b/i.test(c) ? "Machine wash" : "Wash with warm soapy water")],
  [/\brinse\b/i, "drop", "Rinse after use"],
  [/\bwipe\b(?!.*\bhands\b)/i, "sparkle", (c) => (/\bdamp\b/i.test(c) ? "Wipe with a damp cloth" : "Wipe with a dry cloth")],
  [/\bmicrowave\b/i, "microwave", (c) => (NOT.test(c) ? "Not for the microwave" : "Microwave safe")],
  [/\bdishwasher\b/i, "drop", (c) => (NOT.test(c) ? "Not for the dishwasher" : "Dishwasher safe")],
  [/\b(freeze|freezer)\b/i, "snow", (c) => (NOT.test(c) ? "Do not freeze" : "Freezer safe")],
  [/\bgets hot\b/i, "thermo", "Gets hot in use"],
  [/\bboiling water\b/i, "thermo", "No boiling water"],
  [/\b(away from|out of) water\b/i, "drop", "Keep away from water"],
  [/\bperfume\b/i, "wand", "No perfume or creams"],
  [/\bpoint\b.*\bsun\b/i, "sun", "Never point it at the sun"],
  [/\bout of (direct )?sun(light)?\b/i, "sun", "Keep out of direct sun"],
  [/\bshade\b/i, "sun", "Dry in the shade"],
  [/\bdry (well|fully|before)\b/i, "check", (c) => (/\bdry before (use|using)\b/i.test(c) ? "Dry before use" : "Dry fully before storing")],
  [/\bstore it dry\b|\bkeep dry\b/i, "box", "Store it dry"],
  [/\bvery young children\b/i, "shield", "Not for very young children"],
  [/\badult\b/i, "user", "Use with an adult"],
  [/\bbatteries out\b/i, "battery", "Take batteries out when not in use"],
  [/\bnot food\b/i, "info", "This is not food"],
  [/\bsignatures\b/i, "pen", "Not for signatures"],
  [/\b(cap|caps)\b.*\bafter use\b/i, "check", "Close the cap after use"],
  [/\bsealed\b/i, "lock", "Keep it sealed"],
];

const clauses = (paras: string[]) => paras.flatMap((p) => p.split(/(?<=[.!?;])\s+/)).map((c) => c.trim()).filter(Boolean);
const rulesFor = (c: string) => CARE_RULES.filter(([re]) => re.test(c));

/** The care paragraphs as icon tips; `notes` are the clauses no tip stands for, in the shop's own words. */
export function careTips(paras: string[]): { tips: CareTip[]; notes: string[] } {
  const tips = new Map<string, CareTip>();
  const notes: string[] = [];
  for (const c of clauses(paras)) {
    const hits = rulesFor(c);
    if (!hits.length) notes.push(capital(c.replace(/;$/, ".")));
    for (const [, icon, label] of hits) {
      const text = typeof label === "string" ? label : label(c);
      if (!tips.has(text)) tips.set(text, { icon, label: text });
    }
  }
  return { tips: [...tips.values()], notes };
}

/** A row of one or two icons looks unfinished: top it up with care that suits anything. */
export function fillTips(tips: CareTip[]): CareTip[] {
  const extra: CareTip[] = [
    ...(tips.some((t) => t.icon === "sun") ? [] : [{ icon: "sun", label: "Keep out of direct sun" } as CareTip]),
    { icon: "hand", label: "Handle with care" },
  ];
  return [...tips, ...extra.slice(0, Math.max(0, 3 - tips.length))];
}

/** "Two ways to drink: straw or spout" is a heading and its line; so is "Holds 710 ml, enough for a day out". */
export function toPoint(line: string): Point {
  const s = line.trim();
  const m = /^([^:]{3,40}):\s+(.+)$/.exec(s) ?? /^([^,]{12,40}),\s+(\S+(?:\s+\S+){3,})$/.exec(s);
  return m ? { line: s, title: m[1].trim(), text: capital(m[2].trim()) } : { line: s, title: s, text: null };
}

export function readDescription(text: string): Described {
  const out: Described = { lead: null, intro: [], points: [], care: [], more: [], specs: {} };
  let opening = true;
  for (const block of text.split(/\n\s*\n/)) {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    // Taken out before the rest is read, so "Materials: …" never lands in a paragraph.
    for (let i = lines.length - 1; i >= 0; i--) {
      const m = SPEC.exec(lines[i]);
      if (!m) continue;
      out.specs[specKey(m[1])] = m[2].trim();
      lines.splice(i, 1);
    }
    const bullets = lines.filter((l) => BULLET.test(l));
    const para = lines.filter((l) => !BULLET.test(l)).join(" ");
    if (para) {
      if (out.intro.length === 0) out.intro.push(para);
      else if (clauses([para]).some((c) => rulesFor(c).length > 0)) out.care.push(para);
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

/** "27 cm tall, 10 cm wide" → the two labels a dimension picture carries; null when either is missing. */
export function measures(size?: string): { tall: string; wide: string } | null {
  const of = (word: string) => new RegExp(`([\\d.]+ ?(?:cm|mm|in))\\s+${word}`, "i").exec(size ?? "")?.[1];
  const tall = of("(?:tall|high)");
  const wide = of("wide");
  return tall && wide ? { tall, wide } : null;
}

const POINT_ICONS: [RegExp, IconName][] = [
  [/\block/i, "lock"],
  [/\bstraw|\bsip|\bspout|\bdrink/i, "drop"],
  [/\bhandle|\bloop|\bcarry/i, "hand"],
  [/\bcolou?r|\bdesign|\bprint|\bfinish/i, "sparkle"],
  [/\binsulat|\bcold|\bhot\b|\bvacuum/i, "thermo"],
  [/\bholds|\d ?(?:ml|l)\b|\bglasses/i, "bottle"],
  [/\bclean|\bwash/i, "drop"],
];
/** The icon a selling point sits beside: what its heading is about, then its text. */
export const pointIcon = (p: Point): IconName => (POINT_ICONS.find(([re]) => re.test(p.title)) ?? POINT_ICONS.find(([re]) => re.test(p.text ?? "")))?.[1] ?? "check";
