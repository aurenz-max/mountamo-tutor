/** Frog eggs: a clump of clear jelly balls in water, each with a small dark tadpole starting inside. */
import { Body } from '../../kit/flesh.mjs';

const TAU = 2 * Math.PI, FROM = [-1.6, 1.9, 5.4];
// Many small balls pressed together in a low wide heap, each in the dip between its neighbours, no two alike.
const ROWS = [[1, 0], [6, 0.17], [11, 0.32], [16, 0.47]];
const EGGS = ROWS.flatMap(([of, w], row) => Array.from({ length: of }, (_, k) => { const a = (k / of) * TAU + row * 0.5 + 0.1 * Math.sin(k * 9 + row), i = row * 7 + k; return [w * Math.cos(a) * 1.2, 0.42 - 0.62 * w * w - 0.12 * w + 0.02 * Math.sin(i * 5), w * 0.8 * Math.sin(a), 0.122 + 0.01 * Math.sin(i * 7)]; }));
const round = (b, name, [x, y, z], r, wide, n = 28) => b.loft(name, Array.from({ length: n / 2 }, (_, i) => { const a = (i / (n / 2 - 1)) * Math.PI * 0.998 + 0.003; return Array.from({ length: n }, (_, j) => { const q = (j / n) * TAU; return [x + r * wide * Math.sin(a) * Math.cos(q), y + r * Math.sin(a) * Math.sin(q), z + r * Math.cos(a)]; }); }));

export function build(t = 0) {
  const b = new Body(); b.floating = true;
  EGGS.forEach(([x, y, z, r], i) => {
    const q = 0.008 * Math.sin(TAU * t + i), at = [x + q, y + q, z], n = Math.hypot(...FROM);
    round(b, 'jelly', at, r, 1);
    // The tadpole that has started inside is curled like a comma, each its own way round. It is drawn at the front of its
    // ball, where it shows through the clear jelly.
    const mid = at.map((v, k) => v + (FROM[k] / n) * r * 0.97), turn = i * 2.4;
    const spot = (k) => { const a = turn + k * 0.28, d = r * 0.3; return [mid[0] + d * Math.cos(a), mid[1] + d * Math.sin(a), mid[2] + 0.014]; };
    round(b, 'young', spot(0), r * 0.27, 1, 20);
    b.loft('young', Array.from({ length: 12 }, (_, k) => { const [x, y, z] = spot(k), a = turn + k * 0.28, q = r * 0.17 * (1 - k / 11.5) ** 0.7; return Array.from({ length: 14 }, (_, j) => { const h = (j / 14) * TAU; return [x + q * Math.cos(h) * Math.cos(a), y + q * Math.cos(h) * Math.sin(a), z + q * 0.6 * Math.sin(h)]; }); }));
  });
  return b;
}
export const mats = { jelly: { color: '#8fb8ae', gloss: 0.95, thin: 0.5 }, young: { color: '#2b2a1c', gloss: 0.15, line: false } };
export const paint = (name) => (name === 'young' ? 'young' : 'jelly');
export const creature = { view: { from: FROM, to: [0, 0.2, 0], fov: 17, size: 1000 }, motion: { seconds: 3, frames: 12 }, still: 0, floating: true, build, mats, paint, base: 'jelly', cell: 0.012 };
