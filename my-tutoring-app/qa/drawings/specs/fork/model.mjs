/** A steel fork. Centimetres divided by four. */
import { Model, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 5.4, 6.8], to: [-0.02, 0.12, 0], fov: 25, size: 1000 };
const steel = paint('#a4afbc', 0.9);

export function build() {
  const m = new Model(), lift = (x) => 0.1 + 0.22 * Math.exp(-(((x + 0.75) / 0.42) ** 2)) + 0.1 * Math.max(0, x - 0.6) ** 1.4 + (x < -1.4 ? (-1.4 - x) * 0.16 : 0);
  m.move(turnY(22), () => {
    const bar = (rows, tag, over) => mesh(m, rows.map(([x, z, w, h]) => Array.from({ length: 22 }, (_, j) => { const a = (j / 22) * 2 * Math.PI; return [x, lift(x) + h * Math.sin(a), z + w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7]; })), { mat: steel, tag, over });
    const line = (p, n) => smooth(p, n);
    m.part('points', () => { [-0.33, -0.11, 0.11, 0.33].forEach((z, i) => bar(line([[-1.12, z, 0.085, 0.045], [-1.5, z, 0.075, 0.045], [-1.95, z, 0.06, 0.04], [-2.12, z, 0.03, 0.025], [-2.16, z, 0.003, 0.003]], 22), `t${i}`, i ? [`t${i - 1}`] : [])); });
    m.part('fork', () => bar(line([[-1.28, 0, 0.42, 0.03], [-1.2, 0, 0.43, 0.05], [-1.0, 0, 0.42, 0.055], [-0.78, 0, 0.3, 0.06], [-0.55, 0, 0.13, 0.07], [-0.2, 0, 0.085, 0.07], [0.5, 0, 0.1, 0.06], [1.3, 0, 0.17, 0.05], [1.9, 0, 0.2, 0.045], [2.1, 0, 0.13, 0.035], [2.16, 0, 0.01, 0.01]], 60), 'fork', ['t0', 't1', 't2', 't3']));
  });
  return m;
}

export const views = {
  topics: ['a fork', 'forks'],
  whole: { says: 'A fork picks up food.' },
  parts: {
    says: 'Push the tines into the food. Lift it with the handle.',
    shows: [
      { name: 'Tines', hue: 'pink', of: ['points'], tells: 'They are the thin points.', at: [-1.42, 0.33, 0.62] },
      { name: 'Handle', hue: 'blue', of: ['fork'], tells: 'It is for holding.', at: [-0.86, -0.14, -0.07] },
    ],
  },
};
