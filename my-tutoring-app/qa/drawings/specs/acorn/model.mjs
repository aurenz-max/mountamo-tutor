/** An acorn: a shiny brown nut in its rough cup, lying down. Centimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.4, 7.4], to: [0, 0.6, 0], fov: 23, size: 1000 };

export function build() {
  const m = new Model(), N = 72, turn = (line, k = () => 1) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = Math.max(1e-4, r) * k(a, y); return [q * Math.cos(a), y, q * Math.sin(a)]; }));
  // It leans on its side with the cup to the right.
  m.move(at(0.1, 0.72, 0, 62).multiply(turnX(-24)), () => {
    m.part('nut', () => mesh(m, turn(smooth([[0.55, 0.25], [0.68, 0.1], [0.72, -0.3], [0.66, -0.75], [0.47, -1.12], [0.2, -1.33], [0.07, -1.4], [0.03, -1.5], [0.001, -1.51]], 44)), { mat: { color: '#9a5a22', gloss: 0.66 }, tag: 'nut' }));
    m.part('cup', () => mesh(m, turn(smooth([[0.5, 0.1], [0.68, -0.07], [0.79, -0.05], [0.83, 0.06], [0.76, 0.34], [0.5, 0.56], [0.16, 0.65], [0.085, 0.74], [0.07, 0.98], [0.001, 0.99]], 64), (a, y) => (y > 0.62 ? 1 : 1 + 0.03 * Math.sin(a * 18 + Math.floor(y * 11) * Math.PI) * Math.sin(y * 34))), { mat: { color: '#5a3a1c', gloss: 0.12 }, over: 'nut' }));
  });
  return m;
}
export { views } from './views.mjs';
