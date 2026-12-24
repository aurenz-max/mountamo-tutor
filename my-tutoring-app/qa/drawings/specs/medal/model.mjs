/** A gold medal. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing, starOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), gold = paint('#dca21c', 0.8), Y = -0.75;
  m.part('ribbon', () => { for (const s of [1, -1]) { m.ext({ pts: [[s * 0.95, 2.0], [s * 0.25, 2.0], [-s * 0.3, 0.55], [s * 0.3, 0.45]], from: -0.08 + (s < 0 ? 0.06 : 0), to: -0.04 + (s < 0 ? 0.06 : 0), mat: paint('#1f5fb8', 0.25) }); m.marks([[[s * 0.72, 2.0], [s * 0.48, 2.0], [-s * 0.1, 0.52], [s * 0.1, 0.48]]], -0.04 + (s < 0 ? 0.06 : 0), paint('#d8323a', 0.25)); } });
  m.part('ring', () => tube(m, circle(0.17, 28, 0, 0.42).map(p => [...p, 0.02]), 0.05, gold, { n: 12, loop: true }));
  m.part('medal', () => { m.ext({ pts: Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, r = 1.12 * (1 + 0.03 * Math.cos(12 * a)); return [r * Math.cos(a), Y + r * Math.sin(a)]; }), from: -0.1, to: 0.08, bevel: 0.04, mat: gold, crease: 60 }); m.ext({ pts: circle(0.86, 64, 0, Y), from: 0.08, to: 0.12, bevel: 0.02, mat: paint('#c1860e', 0.6), crease: 60 }); m.ext({ pts: starOf(0, Y, 0.62, { inner: 0.45 }), from: 0.12, to: 0.2, bevel: 0.05, mat: paint('#f0c548', 0.8) }); });
  return m;
}
