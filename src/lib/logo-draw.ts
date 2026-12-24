/*
 * The Minimo Atelier logo as pen strokes, traced over public/brand/logo.png,
 * so it can write itself letter by letter (see .logo-draw in base.css). If the
 * logo file ever changes, these strokes have to be redrawn to match.
 */

/** Each letter of "minimo", in the order it is written: the stroke and how long it takes (ms). */
const WORD: [d: string, ms: number][] = [
  ["M11.5 207.7V177.3A30.6 30.6 0 0 1 72.7 177.3V207.7V177.3A31.5 30.6 0 0 1 135.7 177.3V207.7", 420],
  ["M158.5 148V207.7", 130],
  ["M181.2 207.7V175.7A28.65 29 0 0 1 238.5 175.7V207.7", 260],
  ["M260.7 148V207.7", 130],
  ["M283.3 207.7V175A24.45 28 0 0 1 332.2 175V207.7V175A24.55 28 0 0 1 381.3 175V207.7", 380],
  ["M435.3 145.8A33.6 31.5 0 0 0 435.3 208.800A33.6 31.5 0 0 0 435.3 145.8", 300],
];
const ATELIER = [
  "M98.6 259.8L109.3 237.6L120 259.8M102.8 252.3H116",
  "M145.2 237.4H163.7M154.3 237.4V259.8",
  "M208.5 237.4H193.2V258.4H208.7M193.2 248H206.8",
  "M239.5 236V258.4H253.7",
  "M283.6 236V259.8",
  "M332.8 237.4H317.5V258.4H333M317.5 248H331",
  "M363.2 259.8V237.4H371.5A7.3 6.4 0 0 1 371.5 250.2H363.2M372.2 250.2L379.6 259.8",
];
/** The three petals, with the point each one grows from. */
const PETALS = [
  '<ellipse cx="207" cy="71" rx="44" ry="32" transform="rotate(33 207 71)" fill="#f3c669"/>',
  '<ellipse cx="286" cy="98.7" rx="42.3" ry="25.2" transform="rotate(-38 286 98.7)" fill="#dfa99a"/>',
  '<path d="M267.3 65.600C264 52 260.3 38 260.3 25C260.3 12 267 5.2 274.5 5.200C282 5.2 287.5 13 287.7 24.700C292 19 300 14 307 14C313.5 14 316.7 18.5 316.7 24C316.7 40 295 54 267.3 65.600Z" fill="#ca7e45"/>',
];

/** The logo as an SVG that writes itself once, then stays. */
export function logoDrawSvg() {
  let at = 100;
  const step = (html: (delay: number) => string, ms: number) => {
    const out = html(at);
    at += ms;
    return out;
  };
  const stroke = (d: string, ms: number, delay: number) => `<path pathLength="1" d="${d}" style="--at:${delay}ms;--ms:${ms}ms"/>`;
  const word = WORD.map(([d, ms]) => step((t) => stroke(d, ms, t), ms)).join("");
  const dot = `<circle class="ld-pop" cx="158.7" cy="119.9" r="10.3" fill="#763f1f" style="--at:${at - 100}ms"/>`;
  const petals = PETALS.map((p) => step((t) => `<g class="ld-pop" style="--at:${t}ms">${p}</g>`, 110)).join("");
  const small = ATELIER.map((d) => step((t) => stroke(d, 160, t), 70)).join("");
  return (
    `<svg class="logo-draw" viewBox="0 0 480 265" aria-hidden="true" fill="none" stroke="#763f1f">` +
    `<g stroke-width="12.2" stroke-linecap="round" stroke-linejoin="round">${word}</g><g stroke="none">${dot}${petals}</g><g stroke-width="2.9">${small}</g></svg>`
  );
}
