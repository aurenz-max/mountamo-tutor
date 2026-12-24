/** A maple leaf in the fall. */
import { at, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, linear } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.7, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), h = [[0, 1.75], [0.24, 1.28], [0.5, 1.4], [0.42, 0.62], [0.82, 1.0], [0.92, 0.78], [1.42, 0.86], [1.26, 0.42], [1.5, 0.28], [0.78, -0.32], [0.88, -0.62], [0.1, -0.52]], o = [...h, ...h.slice(1).map(([x, y]) => [-x, y]).reverse()], a = linear('#cf2a1c'), b = linear('#e8862a'), vein = paint('#7d1410', 0.2);
  m.move(at(0, 0, 0, -10), () => { m.part('stalk', () => tube(m, smooth([[0, -0.4, 0], [0.03, -1.1, 0], [0.16, -1.75, 0]], 12), 0.05, paint('#8a2a16', 0.3), { n: 12 }));
    m.part('leaf', () => { m.ext({ pts: round(o, 0.03, 2), from: -0.05, to: 0.05, bevel: 0.03, mat: paint('#cc2c1c', 0.35), crease: 20 }); m.lines([[[0, -0.5], [0, 1.45]], [[0, -0.42], [0.72, 0.42], [1.15, 0.62]], [[0, -0.42], [-0.72, 0.42], [-1.15, 0.62]], [[0, -0.46], [0.68, -0.42]], [[0, -0.46], [-0.68, -0.42]], [[0, 0.55], [0.32, 1.05]], [[0, 0.55], [-0.32, 1.05]], [[0.5, 0.17], [1.1, 0.24]], [[-0.5, 0.17], [-1.1, 0.24]]], 0.05, 0.035, vein); }); });
  return m;
}
