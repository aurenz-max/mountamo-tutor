/** A tied sack of money. */
import { at, circle, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';
import { Laid, facing, starOf } from '../../kit/laid.mjs';

export const view = facing(1.4, { up: 1, side: 1.2 });

export function build() {
  const m = new Laid(), cloth = paint('#b98a4a', 0.1), gold = paint('#dca21c', 0.7);
  m.part('bag', () => { turned(m, smooth([[0.001, 0], [0.9, 0], [1.4, 0.22], [1.58, 0.8], [1.35, 1.5], [0.8, 2.05], [0.42, 2.3], [0.36, 2.4]], 44), { n: 80, k: (a, y) => 1 + 0.035 * Math.sin(11 * a) * Math.max(0, (y - 1.1) / 1.2) + 0.015 * Math.sin(3 * a), mat: cloth }); turned(m, smooth([[0.36, 2.4], [0.46, 2.52], [0.78, 2.85], [0.86, 2.98]], 16), { n: 80, k: (a, y) => 1 + 0.09 * Math.sin(11 * a) * Math.min(1, (y - 2.35) * 2.5), mat: cloth, both: true }); });
  m.part('string', () => { tube(m, circle(0.42, 40).map(([x, z]) => [x, 2.38, z]), 0.075, paint('#c43a28', 0.2), { n: 12, loop: true, up: [0, 1, 0] }); for (const s of [-1, 1]) tube(m, smooth([[0.1, 2.36, 0.46], [0.1 + s * 0.3, 2.15, 0.72], [0.1 + s * 0.38, 1.85, 0.95]], 10), 0.05, paint('#c43a28', 0.2), { n: 10 }); });
  m.part('coin', () => m.move(at(-0.05, 0.92, 1.45).multiply(turnX(-10)), () => { m.ext({ pts: circle(0.58, 60), from: 0, to: 0.12, bevel: 0.04, mat: gold, crease: 60 }); m.marks([starOf(0, 0, 0.4)], 0.12, paint('#8a5a08', 0.3)); }));
  return m;
}
