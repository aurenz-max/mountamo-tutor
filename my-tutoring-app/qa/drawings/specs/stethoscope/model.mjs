/** A stethoscope, laid out. Decimetres. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube, oval } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), hose = paint('#1b66b5', 0.45), steel = M.chrome;
  m.part('tube', () => tube(m, smooth([[0, 0.1, 0], [0, -0.55, 0], [-0.12, -1.25, 0], [-0.75, -1.75, 0], [-1.45, -1.35, 0.03], [-1.42, -0.6, 0.05], [-1.3, -0.25, 0.05]], 50), 0.095, hose, { n: 16 }));
  for (const s of [-1, 1]) { m.part('tube', () => tube(m, smooth([[0, 0.05, 0], [s * 0.3, 0.3, 0], [s * 0.72, 0.85, 0], [s * 0.85, 1.25, 0]], 24), 0.085, hose, { n: 16 })); m.part('ear-pieces', () => { tube(m, smooth([[s * 0.85, 1.2, 0], [s * 0.86, 1.7, 0], [s * 0.6, 2.15, 0], [s * 0.4, 2.2, 0]], 24), 0.05, steel, { n: 12 }); m.move(at(s * 0.36, 2.2, 0, s * 90), () => oval(m, [0, 0, 0], [0.1, 0.13, 0.1], paint('#2b3240', 0.3))); }); }
  m.part('listening-piece', () => m.move(at(-1.27, 0.2, 0.05), () => { m.rod([0, -0.62, 0], [0, -0.35, 0], 0.075, steel); m.ext({ pts: circle(0.47, 60), from: -0.1, to: 0.1, bevel: 0.05, mat: steel, crease: 60 }); m.ext({ pts: circle(0.36, 54), from: 0.1, to: 0.13, bevel: 0.02, mat: paint('#dfe5ec', 0.5), crease: 60 }); }));
  return m;
}
