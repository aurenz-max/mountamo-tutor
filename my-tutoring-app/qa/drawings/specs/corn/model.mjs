/** An ear of corn with its husk peeled back. Decimetres times two. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, seen, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.2, 8.4], to: [0.1, 0.42, 0], fov: 25, size: 900 };
const seed = [{ color: '#d99a06', gloss: 0.6 }, { color: '#e3ad1c', gloss: 0.6 }], husk = { color: '#5d9a30', gloss: 0.2 };

export function build() {
  const m = new Model(), R = (y) => 0.44 * Math.min(1, Math.sqrt(Math.max(0, 1 - ((y - 0.1) / 1.72) ** 4 * (y > 0.1 ? 1 : 0.3))));
  m.move(at(-0.35, 0.5, 0.1, -64), () => {
    m.part('cob', () => turned(m, smooth([[0.001, -1.3], [0.3, -1.25], [0.38, -1], [0.4, 0], [0.34, 1], [0.16, 1.66], [0.001, 1.72]], 26), { n: 32, mat: paint('#b98412', 0.1), tag: 'cob' }));
    m.part('seeds', () => { for (let j = 0; j < 14; j++) for (let i = 0; i < 25; i++) {
      const y = -1.0 + i * 0.108, a = ((j + (i % 2) * 0.04) / 14) * 2 * Math.PI, r = R(y), k = 0.62 + 0.38 * (r / 0.44), n = [Math.cos(a), 0.12, Math.sin(a)]; if (r < 0.12 || !seen(m, view, [r * Math.cos(a), y, r * Math.sin(a)], n)) continue;
      m.move(at(0, y, 0).multiply(turnY((-a * 180) / Math.PI)), () => oval(m, [r - 0.02, 0, 0], [0.075, 0.057, 0.1 * k], seed[(i * 3 + j * 5) % 7 > 4 ? 1 : 0], { n: 10, rows: 6, over: 'cob', noShadow: true, tag: 'seed' }));
    } });
    const leaf = (deg, l, bend, o) => m.move(turnY(deg), () => mesh(m, Array.from({ length: 21 }, (_, i) => { const u = i / 20, w = 0.42 * Math.sin(Math.PI * Math.min(1, 0.22 + 0.78 * u)) ** 0.8, out = 0.4 + bend * u ** 2, y = -1.36 + l * u - bend * 0.35 * u ** 3; return Array.from({ length: 9 }, (_, j) => { const v = j / 4 - 1; return [out - 0.24 * v * v * (1 - 0.6 * u) + 0.012 * Math.cos(v * 22), y + 0.04 * v * v, v * w]; }); }), { mat: husk, ring: false, ...o }));
    m.part('husk', () => { leaf(150, 2.1, 0.7, { tag: 'h0' }); leaf(-20, 1.75, 0.75, { tag: 'h1', over: ['cob', 'seed'] }); leaf(-62, 1.15, 0.5, { tag: 'h2', over: ['cob', 'seed', 'h1'] }); leaf(-118, 1.35, 0.35, { tag: 'h3', over: ['cob', 'seed', 'h1', 'h2'] }); tube(m, [[0, -1.75, 0], [0, -1.5, 0], [0, -1.24, 0]], (u) => 0.13 + 0.1 * u, husk, { up: [0, 0, 1], over: ['cob', 'h0'] }); });
  });
  return m;
}
export { views } from './views.mjs';
