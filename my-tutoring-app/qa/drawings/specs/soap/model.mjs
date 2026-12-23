/** A pink bar of soap with bubbles. Decimetres divided by three. */
import { Model, circle, turnY } from '../../kit/solids.mjs';
import { tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 4.0, 7.4], to: [0.05, 0.42, 0], fov: 23, size: 850 };
const pink = { color: '#d07a98', gloss: 0.55 }, foam = { color: '#c4dcec', gloss: 0.7 };

export function build() {
  const m = new Model(), top = (x, z) => 0.62 - 0.07 * (1 - (x / 1.2) ** 2) * (1 - (z / 0.75) ** 2);
  m.move(turnY(14), () => {
    m.part('soap', () => cushion(m, { x: [-1.25, 1.25], y: [0, 0.66], z: [-0.8, 0.8], sq: 3.6, edge: 3.2, mat: pink, n: 60, rows: 26, tag: 'soap' }));
    // A ring and a star are pressed into the top.
    m.part('mark', () => { const on = (p, w) => tube(m, [...p, p[0], p[1]].map(([x, z]) => [x, top(x * 0.2, z * 0.2) + 0.075, z]), w, { color: '#b3607e', gloss: 0.4 }, { n: 8, up: [0, 1, 0], over: 'soap', noShadow: true, flat: 0.4 }); on(circle(1, 60).map(([x, z]) => [0.88 * x, 0.5 * z]), 0.024); on(Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.14 : 0.33; return [r * Math.cos(a), r * Math.sin(a)]; }), 0.022); });
  });
  const bub = [[-1.2, 0.2, 0.75, 0.2], [-0.95, 0.16, 1.02, 0.15], [-1.42, 0.14, 0.45, 0.14], [-0.68, 0.12, 1.12, 0.11], [1.15, 0.2, 0.72, 0.2], [0.85, 0.14, 0.95, 0.14], [1.38, 0.14, 0.42, 0.14], [1.2, 0.72, -0.1, 0.17], [1.02, 0.78, 0.14, 0.11], [1.0, 1.35, -0.2, 0.15], [-0.9, 1.45, -0.2, 0.19], [-0.5, 1.2, 0, 0.1]];
  m.part('bubbles', () => bub.forEach(([x, y, z, r], i) => { m.ball({ at: [x, y, z], r, mat: foam, over: ['soap'], tag: `b${i}` }); m.ball({ at: [x - r * 0.35, y + r * 0.42, z + r * 0.72], r: r * 0.16, mat: { color: '#ffffff', glow: 1, gloss: 0 }, over: ['soap', `b${i}`], noShadow: true }); }));
  return m;
}
