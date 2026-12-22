/** A blue glazed mug of cocoa. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, smooth, tube, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.6, 7.2], to: [0.16, 0.68, 0], fov: 18, size: 1000 };
const blue = linear('#1c62b8'), clay = linear('#b98f68');

export function build() {
  const m = new Model(), glaze = { color: '#1c62b8', gloss: 0.85, skin: (p) => mix(blue, clay, (0.13 - p[1] + 0.012 * Math.sin(Math.atan2(p[2], p[0]) * 5)) * 40) };
  m.part('handle', () => tube(m, smooth([[0.62, 1.12, 0.0], [0.8, 1.17, 0.0], [1.0, 1.08, 0.0], [1.09, 0.8, 0.0], [1.02, 0.5, 0.0], [0.82, 0.33, 0.0], [0.6, 0.32, 0.0]], 30), 0.085, glaze, { flat: 1.35, tag: 'handle' }));
  m.part('mug', () => vessel(m, {
    out: smooth([[0.001, 0.0], [0.5, 0.0], [0.6, 0.03], [0.66, 0.12], [0.69, 0.4], [0.7, 0.9], [0.71, 1.34], [0.7, 1.385], [0.675, 1.4], [0.65, 1.385]], 44),
    inn: smooth([[0.62, 0.9], [0.63, 1.15], [0.65, 1.385]], 12), mat: glaze, inside: paint('#e8e2d4', 0.7), over: 'cocoa', tag: 'inside' }));
  m.part('cocoa', () => m.lathe({ line: [[0.632, 1.18], [0.001, 1.182]], n: 56, mat: { color: '#5a2f18', gloss: 0.6, skin: (p) => mix(linear('#5a2f18'), linear('#b98a62'), (Math.hypot(p[0], p[2]) - 0.54) * 9) }, over: 'inside', tag: 'cocoa' }));
  return m;
}
