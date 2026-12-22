/** A glass cube, one unit each way. */
import { Model, rect, turnY } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .5, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cube', () => m.move(turnY(12), () => m.ext({ pts: rect(-0.5, 0, 0.5, 1), from: -0.5, to: 0.5, bevel: 0, mat: crystal('#0ea5e9') })));
  return m;
}
