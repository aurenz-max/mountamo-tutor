/** A glass ball. */
import { Model } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .55, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('ball', () => m.ball({ at: [0, 0.55, 0], r: 0.55, mat: crystal('#0891b2') }));
  return m;
}
