/** A paper cup of orange juice with a striped straw. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, smooth, tube, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.4, 7.2], to: [0.05, 0.85, 0], fov: 20, size: 1000 };

export function build() {
  const m = new Model(), white = linear('#e6eaf0'), red = linear('#c01525');
  // A paper cup is wider at its rolled rim than at its foot.
  const body = { color: '#1660b4', gloss: 0.45, skin: (p) => (p[1] > 1.31 ? white : linear('#0f56a8')) };
  m.part('cup', () => vessel(m, {
    out: smooth([[0.001, 0.03], [0.43, 0.02], [0.47, 0.0], [0.49, 0.03], [0.64, 1.3], [0.69, 1.33], [0.69, 1.39], [0.65, 1.41]], 60),
    inn: smooth([[0.58, 0.85], [0.61, 1.1], [0.645, 1.4]], 12), mat: body, inside: paint('#dfe3ea', 0.3), tag: 'inside', over: ['drink', 'straw'], n: 72 }));
  m.solids.at(-1).tag = 'cup';
  // The printed wave is a skin of its own, so its edge is sharp.
  m.part('wave', () => mesh(m, Array.from({ length: 13 }, (_, i) => Array.from({ length: 96 }, (_, j) => { const a = (j / 96) * 2 * Math.PI, y = 0.09 + ((0.66 + 0.09 * Math.sin(a * 5)) * i) / 12, r = 0.518 + 0.118 * y; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: paint('#2595cc', 0.45), on: 'cup' }));
  m.part('drink', () => m.lathe({ line: [[0.605, 1.12], [0.001, 1.122]], n: 56, mat: paint('#e07a08', 0.7), over: 'inside', tag: 'drink' }));
  m.part('straw', () => tube(m, smooth([[-0.1, 1.12, 0.05], [0.12, 1.75, -0.05], [0.2, 1.98, -0.08], [0.36, 2.08, -0.05], [0.62, 2.13, 0.02]], 60), 0.055, { color: '#ffffff', gloss: 0.5, skin: (p) => (Math.sin((p[1] + p[0] * 0.9) * 26 + Math.atan2(p[2], p[0] - 0.1)) > 0 ? red : white) }, { over: ['drink'], tag: 'straw', n: 20 }));
  return m;
}
