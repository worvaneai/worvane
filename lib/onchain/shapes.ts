/**
 * A fingerprint as a picture. Each of its 64 digits has a shape: eight of them, and the same eight cut out of a square.
 * Two pictures are the same only when the two fingerprints are, so a changed receipt can be told by eye.
 */
const n = (x: number) => String(+x.toFixed(2));
function shape(d: number, x: number, y: number): string {
  const p = (a: number, b: number) => `${n(x + a)} ${n(y + b)}`, disc = (r: number) => `M${p(5 + r, 5)}A${r} ${r} 0 1 1 ${p(5 - r, 5)}A${r} ${r} 0 1 1 ${p(5 + r, 5)}Z`;
  return [
    `M${p(0, 0)}H${n(x + 10)}A10 10 0 0 1 ${p(0, 10)}Z`,
    `M${p(10, 0)}V${n(y + 10)}A10 10 0 0 1 ${p(0, 0)}Z`,
    `M${p(10, 10)}H${n(x)}A10 10 0 0 1 ${p(10, 0)}Z`,
    `M${p(0, 10)}V${n(y)}A10 10 0 0 1 ${p(10, 10)}Z`,
    disc(5),
    `M${p(0, 0)}A10 10 0 0 1 ${p(10, 10)}A10 10 0 0 1 ${p(0, 0)}Z`,
    `M${p(0, 10)}V${n(y + 5)}A5 5 0 0 1 ${p(10, 5)}V${n(y + 10)}Z`,
    disc(5) + disc(2),
  ][d % 8] + (d > 7 ? `M${p(0, 0)}H${n(x + 10)}V${n(y + 10)}H${n(x)}Z` : '');
}
/** One path for a square of 80 by 80. Fill it with the even-odd rule. */
export const shapesOf = (hash: string) => [...hash.replace(/^0x/, '').slice(0, 64)].map((c, i) => shape(parseInt(c, 16), (i % 8) * 10, (i >> 3) * 10)).join('');
