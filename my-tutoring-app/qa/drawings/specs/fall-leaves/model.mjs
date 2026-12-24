/** Three fallen leaves. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid();
  const leaf = (x, y, z, d, s, half, c, v) => m.move(at(x, y, z, d), () => { const o = smooth([...half, ...half.slice(1, -1).map(([a, b]) => [-a, b]).reverse()], 110, true).map(p => p.map(q => q * s)), wide = (h) => Math.max(...o.filter(p => Math.abs(p[1] - h) < 0.12 * s).map(p => p[0]), 0.05); m.part('stalk', () => tube(m, smooth([[0, -1.2 * s, 0], [0.03 * s, -1.6 * s, 0.02], [0.16 * s, -2.0 * s, 0.05]], 10), 0.04 * s, paint(v, 0.2), { n: 10 })); m.part('leaf', () => { m.ext({ pts: o, from: -0.045, to: 0.045, bevel: 0.03, mat: paint(c, 0.3), crease: 60 }); m.lines([[[0, -1.3 * s], [0, 1.2 * s]], ...[-0.8, -0.3, 0.2, 0.65].flatMap(h => [-1, 1].map(k => [[0, h * s], [k * wide((h + 0.35) * s) * 0.72, (h + 0.38) * s]]))], 0.045, 0.034 * s, paint(v, 0.15)); }); });
  const oak = [[0, 1.55], [0.3, 1.4], [0.32, 1.12], [0.62, 1.05], [0.68, 0.75], [0.45, 0.58], [0.85, 0.45], [0.88, 0.1], [0.5, 0.0], [0.72, -0.22], [0.66, -0.55], [0.32, -0.6], [0.36, -0.95], [0.12, -1.25], [0, -1.3]], oval0 = [[0, 1.6], [0.3, 1.15], [0.62, 0.55], [0.72, 0], [0.62, -0.55], [0.34, -1.05], [0, -1.3]];
  leaf(-0.85, 0.2, -0.2, 38, 1.0, oak, '#9a5a28', '#5e3212'); leaf(0.95, 0.35, -0.05, -34, 0.98, oval0, '#e8a020', '#a8601a'); leaf(0.05, -0.55, 0.15, 8, 1.0, oak, '#d9581c', '#8a2c10');
  return m;
}
