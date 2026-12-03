/**
 * Product search, shared by the quick-search sheet (/api/search) and the
 * /search page, so both find the same things.
 *
 * Forgiving on purpose, because shoppers type fast on phones:
 * - every word must match, in any order ("clip hair" finds "Hair Clip");
 * - plurals match singulars ("hair clips", "earrings", "boxes");
 * - a word matches the start of a word ("uni" finds "Unicorn");
 * - one slip is forgiven in longer words ("unicron", "keychian");
 * - a number is a budget cap ("under 99", "₹150").
 * Results are ranked: name matches first, then category and theme.
 */

const FILLER = new Set(["under", "below", "upto", "up", "to", "within", "rs", "inr", "for", "the", "a", "an", "and", "of", "with", "less", "than"]);

/** Lower-case, drop accents and symbols, so "Pokémon", "hair-clip" and "₹99" all compare plainly. */
export const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** A rough singular: clips → clip, boxes → box, brushes → brush, glass stays glass. */
export const stem = (w: string) => {
  if (w.length > 4 && /(ches|shes|xes|sses|zes)$/.test(w)) return w.slice(0, -2);
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 3 && w.endsWith("s") && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
  return w;
};

/** True when a and b differ by at most one edit (insert, delete, swap or change). */
function nearly(a: string, b: string) {
  if (a === b) return true;
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  if (a.length === b.length) {
    if (a.slice(i + 1) === b.slice(i + 1)) return true; // one changed letter
    return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2); // two swapped
  }
  const [s, l] = a.length < b.length ? [a, b] : [b, a];
  return s.slice(i) === l.slice(i + 1);
}

export type Query = { words: string[]; budget: number | null };

export function parseQuery(q: string): Query {
  const parts = fold(q).split(" ").filter(Boolean);
  let budget: number | null = null;
  const words: string[] = [];
  for (const w of parts) {
    if (/^\d+$/.test(w)) {
      const n = parseInt(w, 10);
      if (n > 0) budget = budget === null ? n : Math.min(budget, n);
      continue;
    }
    if (FILLER.has(w)) continue;
    words.push(stem(w));
  }
  return { words, budget };
}

/** How well one query word fits one field's words: 3 exact, 2 starts with, 1 near miss or inside, 0 none. */
function fit(word: string, field: string[], joined: string) {
  let best = 0;
  for (const t of field) {
    if (t === word) return 3;
    if (t.startsWith(word)) best = Math.max(best, 2);
    else if (word.length >= 4 && t.length >= 4 && nearly(word, t)) best = Math.max(best, 1);
    else if (word.length >= 5 && t.length > word.length + 1 && nearly(word, t.slice(0, word.length))) best = Math.max(best, 1);
  }
  if (!best && word.length >= 4 && joined.includes(word)) best = 1;
  return best;
}

type Fields = { name: string; extra?: string[]; price: number };

/**
 * A score for one item, or 0 when it doesn't match. Name hits weigh three
 * times a category or theme hit, and a name that starts with the query gets
 * a little more, so "pen" puts "Pen Set" ahead of "Pencil Box".
 */
export function score(q: Query, f: Fields): number {
  if (!q.words.length && q.budget === null) return 0;
  if (q.budget !== null && f.price > q.budget) return 0;
  const name = fold(f.name).split(" ").map(stem);
  const extra = (f.extra ?? []).map(fold).join(" ").split(" ").filter(Boolean).map(stem);
  const nameJoined = name.join("");
  const extraJoined = extra.join("");
  let total = 0;
  for (const w of q.words) {
    const n = fit(w, name, nameJoined) * 3;
    const e = fit(w, extra, extraJoined);
    if (!n && !e) return 0;
    total += Math.max(n, e);
  }
  if (q.words.length && name[0]?.startsWith(q.words[0])) total += 2;
  return total || 1; // a budget-only query matches everything under it
}

/** Items that match, best first; ties keep their original order. */
export function rank<T>(items: T[], q: Query, fields: (t: T) => Fields): T[] {
  return items
    .map((t, i) => ({ t, i, s: score(q, fields(t)) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.t);
}
