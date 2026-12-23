/** A blue teapot. Decimetres. */
import { Model, add, circle, cross, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 2.8, 8], to: [0.02, 0.88, 0], fov: 24, size: 900 };
const blue = { color: '#1a66b8', gloss: 0.85 }, white = paint('#dde3ea', 0.7);

export function build() {
  const m = new Model(), body = smooth([[0.001, 0.05], [0.5, 0], [0.56, 0.05], [0.56, 0.1], [0.86, 0.34], [1.02, 0.76], [0.9, 1.16], [0.62, 1.38], [0.5, 1.42]], 50);
  m.part('handle', () => tube(m, smooth([[0.8, 1.22, 0], [1.22, 1.32, 0], [1.52, 1.08, 0], [1.46, 0.68, 0], [1.16, 0.42, 0], [0.86, 0.4, 0]], 40), 0.095, blue, { n: 22, tag: 'handle' }));
  m.part('spout', () => { const p = smooth([[-0.7, 0.5, 0], [-1.12, 0.62, 0], [-1.32, 0.98, 0], [-1.5, 1.36, 0], [-1.68, 1.5, 0]], 34); tube(m, p, (u) => 0.27 - 0.17 * u ** 0.7, blue, { n: 30, ends: false, tag: 'spout' }); const e = p.at(-1), n = unit(sub(p.at(-1), p.at(-3))), u = [0, 0, 1], v = cross(n, u); m.keep({ faces: [{ kind: 'cap', holes: [], n, p: circle(0.075, 24).map(([a, b]) => add(add(add(e, n, 0.004), u, a), v, b)) }], mat: paint('#0a2444', 0.1), over: 'spout' }); });
  m.part('pot', () => turned(m, body, { n: 84, mat: blue, over: ['handle', 'spout'], tag: 'pot' }));
  m.part('band', () => { for (const [r, y] of [[1.028, 0.72], [1.024, 0.84]]) turned(m, [[r - 0.012, y - 0.025], [r, y], [r - 0.012, y + 0.025]], { n: 84, mat: white, over: ['pot', 'handle', 'spout'], noShadow: true }); });
  m.part('lid', () => { turned(m, smooth([[0.55, 1.4], [0.56, 1.44], [0.4, 1.56], [0.16, 1.64], [0.08, 1.67]], 22), { n: 64, mat: blue, over: 'pot', tag: 'lid' }); turned(m, smooth([[0.07, 1.64], [0.07, 1.7], [0.15, 1.78], [0.14, 1.88], [0.06, 1.94], [0.001, 1.95]], 20), { n: 36, mat: white, over: ['lid', 'pot'] }); });
  return m;
}
