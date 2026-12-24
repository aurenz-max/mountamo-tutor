/** A green apple. Centimetres over ten. */
import { paint } from '../../kit/materials.mjs';
import { smooth, linear, mix } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 2.6, 5.2], to: [0, 0.45, 0], fov: 18, size: 1000 };

export function build() {
  const m = new Laid(), line = smooth([[0.1, 0.03], [0.2, 0.0], [0.3, 0.03], [0.4, 0.13], [0.475, 0.28], [0.51, 0.46], [0.5, 0.62], [0.44, 0.76], [0.34, 0.84], [0.22, 0.855], [0.12, 0.81], [0.05, 0.74], [0.0, 0.71]], 30).map(([r, y]) => [Math.max(0, r), y]), g = linear('#5f9e1c'), pale = linear('#b4cc4a');
  m.part('apple', () => m.lathe({ line, n: 64, mat: { color: '#5f9e1c', gloss: 0.7, skin: (p) => { const a = Math.atan2(p[2], p[0]); return mix(g, pale, Math.max(0, (p[1] - 0.62) * 2.2) + 0.12 * Math.sin(a * 23 + Math.sin(a * 7) * 2)); } } }));
  m.part('stem', () => m.hose({ pts: [[0, 0.7, 0], [0.01, 0.84, 0], [0.04, 0.96, 0], [0.1, 1.06, 0]], r: 0.022, mat: paint('#5b3a1e', 0.2) }));
  return m;
}
