/** A glass cylinder standing on its end. */
import { Model, circle } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .6, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cylinder', () => m.ext({ pts: circle(0.45, 72), axis: 'y', from: 0, to: 1.2, bevel: 0.022, mat: crystal('#6366f1') }));
  return m;
}
