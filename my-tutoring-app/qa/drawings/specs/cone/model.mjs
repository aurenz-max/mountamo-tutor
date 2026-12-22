/** A glass cone on its round base. */
import { Model } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';
export const view = { from: [-2.6, 2.9, 6.4], to: [0, .6, 0], fov: 22, size: 1000 };
export function build() {
  const m = new Model();
  m.part('cone', () => m.lathe({ line: [[0.55, 0], [0.55, 0.012], [0, 1.25]], n: 72, mat: crystal('#f59e0b') }));
  return m;
}
