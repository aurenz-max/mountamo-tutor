/** A dinner plate. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-0.5, 8.4, 4.6], to: [0, 0, 0.05], fov: 23, size: 900 };
const china = { color: '#d5dbe3', gloss: 0.8 };

export function build() {
  const m = new Model(), line = smooth([[0.001, 0.03], [0.55, 0.03], [0.72, 0.05], [0.84, 0.13], [1.1, 0.19], [1.32, 0.23], [1.34, 0.2], [1.1, 0.12], [0.7, 0]], 60);
  m.part('dish', () => { turned(m, line, { n: 84, mat: china, tag: 'dish', both: true }); const band = (r, y, w) => tube(m, circle(r, 72).map(([x, z]) => [x, y, z]), w, { color: '#1558a8', gloss: 0.15 }, { n: 8, loop: true, up: [0, 1, 0], flat: 0.25, over: 'dish', noShadow: true }); band(1.25, 0.219, 0.03); band(0.9, 0.152, 0.012); });
  return m;
}
