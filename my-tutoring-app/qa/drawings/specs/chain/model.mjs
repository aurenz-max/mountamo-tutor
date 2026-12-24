/** A steel chain. */
import { at } from '../../kit/solids.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.1, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), st = { color: '#9aa6b6', metal: 1, gloss: 0.65 }, L = 0.42, W = 0.33, r = 0.14, P = 0.92;
  const loop = Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [L * Math.sign(c) * (Math.abs(c) > 0.05 ? 1 : Math.abs(c) / 0.05) + W * c, W * s]; });
  m.move(at(0, 0, 0, -36), () => m.part('chain', () => {
    const X = [-2, -1, 0, 1, 2].map(k => k * P), half = (x, back) => { const p = loop.map(([a, b]) => [x + a, 0, b]).filter(q => (back ? q[2] <= 0.02 : q[2] >= -0.02)); p.sort((a, b) => a[0] - b[0]); const u = p.map((q) => q); tube(m, u, r, st, { n: 18, ends: false, up: [0, 1, 0] }); };
    for (const k of [1, 3]) half(X[k], true);
    for (const k of [0, 2, 4]) tube(m, loop.map(([a, b]) => [X[k] + a, b, 0]), r, st, { n: 18, loop: true });
    for (const k of [1, 3]) half(X[k], false);
  }));
  return m;
}
