/** A green pear. Centimetres times three. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, seen, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 2.4, 8], to: [0.02, 1.08, 0], fov: 22, size: 900 };
const green = linear('#8fa51c'), yellow = linear('#c2b030'), blush = linear('#a8621c');

export function build() {
  const m = new Model(), line = smooth([[0.001, 0.05], [0.2, 0.02], [0.55, 0.08], [0.82, 0.4], [0.84, 0.76], [0.66, 1.16], [0.44, 1.5], [0.36, 1.76], [0.24, 1.93], [0.08, 1.95], [0.001, 1.9]], 60);
  m.move(at(0, 0, 0, -4), () => {
    m.part('pear', () => turned(m, line, { n: 76, k: (a, y) => 1 + 0.018 * Math.sin(3 * a + y), mat: { color: '#8fa51c', gloss: 0.45, skin: ([x, y, z]) => mix(mix(green, yellow, 0.35 + x * 0.5), blush, (x - 0.35) * 0.9 * Math.max(0, 1.4 - y)) }, tag: 'pear' }));
    m.part('stalk', () => tube(m, smooth([[0, 1.86, 0], [0.03, 2.1, 0], [0.14, 2.38, 0.02]], 10), (u) => 0.045 + 0.02 * u * u, { color: '#5d3f1c', gloss: 0.15 }, { n: 14, over: 'pear', tag: 'stalk' }));
    m.part('leaf', () => { const on = (u, v, o = 0) => { const b = 0.27 * Math.sin(Math.PI * u ** 0.75) ** 0.9; return [0.05 - 0.95 * u, 2.05 + 0.3 * Math.sin(u * 2.3) - 0.25 * v * b + o, 0.05 + 0.1 * u + v * b * 0.95]; }; mesh(m, Array.from({ length: 25 }, (_, i) => Array.from({ length: 11 }, (_, j) => on(0.003 + (i / 24) * 0.994, j / 5 - 1))), { mat: { color: '#3f8a1f', gloss: 0.4 }, ring: false, over: ['pear', 'stalk'], tag: 'leaf' }); tube(m, Array.from({ length: 13 }, (_, i) => on((i / 12) * 0.93, 0, 0.012)), (u) => 0.018 * (1 - u) + 0.004, paint('#9fce66', 0.2), { n: 8, over: 'leaf', noShadow: true }); });
  });
  return m;
}
export { views } from './views.mjs';
