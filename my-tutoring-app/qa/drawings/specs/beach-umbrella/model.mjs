/** A sunshade in a heap of sand. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { canopy } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 2.6, 11], to: [0, 1.6, 0], fov: 24, size: 950 };

export function build() {
  const m = new Laid();
  m.part('sand', () => turned(m, smooth([[1.35, 0], [1.1, 0.1], [0.55, 0.28], [0.001, 0.38]], 16), { n: 60, k: (a) => 1 + 0.06 * Math.sin(3 * a), mat: paint('#d9b36a', 0.04) }));
  m.move(at(0, 0, 0, 14), () => { m.part('pole', () => m.rod([0, 0.15, 0], [0, 3.0, 0], 0.06, paint('#dfe5ec', 0.6), { n: 16 })); m.part('umbrella', () => { canopy(m, 1.9, 1.05, [paint('#e8b21c', 0.25), paint('#1f78c4', 0.25)], { y: 2.2, n: 10 }); m.ball({ at: [0, 3.28, 0], r: 0.09, mat: paint('#dfe5ec', 0.5) }); }); });
  return m;
}
