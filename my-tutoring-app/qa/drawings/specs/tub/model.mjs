/** A white bathtub full of bubbles. Decimetres divided by five. */
import { Model } from '../../kit/solids.mjs';
import { mesh, oval, smooth, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-2.4, 3.6, 8.6], to: [0, 0.85, 0], fov: 25, size: 900 };
const china = { color: '#d2d9e2', gloss: 0.8 }, gold = { color: '#d8a834', metal: 1, gloss: 0.8 }, foam = [{ color: '#d3deea', gloss: 0.15 }, { color: '#c3d6e8', gloss: 0.2 }];

export function build() {
  const m = new Model(), N = 80, oval2 = (k, y, up = 0) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), e = 2 / 2.6; return [1.7 * k * Math.sign(c) * Math.abs(c) ** e, y + up * Math.abs(c) ** 3, 0.86 * k * Math.sign(s) * Math.abs(s) ** e]; });
  m.part('feet', () => { for (const [x, z] of [[-1.05, -0.4], [1.05, -0.4], [-1.05, 0.5], [1.05, 0.5]]) { oval(m, [x, 0.1, z], [0.13, 0.1, 0.13], gold, { n: 20, rows: 12, tag: 'foot' }); tube(m, smooth([[x, 0.12, z], [x * 1.04, 0.24, z * 1.05], [x * 0.97, 0.4, z * 0.95]], 8), 0.08, gold, { n: 12, tag: 'foot' }); } });
  m.part('inside', () => mesh(m, [[0.94, 1.22], [0.92, 1.05], [0.88, 0.85]].map(([k, y]) => oval2(k, y, 0.14 * (y > 1.2 ? 1 : 0.8))), { mat: china, flip: true, over: 'foot', tag: 'inside' }));
  m.part('tub', () => mesh(m, smooth([[0.001, 0.26], [0.55, 0.27], [0.74, 0.4], [0.88, 0.7], [0.95, 1.0], [0.98, 1.22]], 26).map(([k, y]) => oval2(k, y, 0.14 * Math.max(0, (y - 0.5) / 0.72))), { mat: china, over: ['inside', 'foot', 'foam'], tag: 'tub' }));
  const rnd = dice(41), all = [];
  for (let i = 0; i < 62; i++) { const a = i * 2.39996, r = Math.sqrt((i + 0.5) / 62), x = 1.4 * r * Math.cos(a), z = 0.62 * r * Math.sin(a); all.push([x, 1.1 + 0.36 * (1 - r * r) + 0.12 * rnd() + 0.05 * Math.abs(x), z, 0.17 + 0.1 * rnd(), i]); }
  m.part('bubbles', () => { all.sort((p, q) => p[2] - q[2]).forEach(([x, y, z, r, i]) => oval(m, [x, y, z], [r, r, r], foam[i % 2], { n: 16, rows: 10, over: ['inside', 'foot'], tag: 'foam' })); });
  m.part('rim', () => tube(m, oval2(0.985, 1.25, 0.14), 0.075, china, { n: 14, loop: true, up: [0, 1, 0], over: ['tub', 'inside'], tag: 'rim' }));
  m.part('tap', () => { const o = { over: ['rim', 'tub', 'foam', 'inside'] }; tube(m, smooth([[1.78, 1.35, 0], [1.8, 1.85, 0], [1.62, 2.05, 0], [1.38, 1.98, 0], [1.33, 1.82, 0]], 20), 0.075, gold, { n: 16, ...o, tag: 'tap' }); for (const s of [-1, 1]) { m.rod([1.79, 1.6, 0], [1.79, 1.6, s * 0.24], 0.035, gold, { ...o }); oval(m, [1.79, 1.6, s * 0.28], [0.075, 0.1, 0.075], china, { n: 16, rows: 10, ...o }); } });
  m.part('loose', () => { for (const [x, y, z, r] of [[-1.1, 2.0, 0.1, 0.13], [-0.7, 2.3, 0, 0.09], [0.5, 2.15, 0.1, 0.11]]) { m.ball({ at: [x, y, z], r, mat: { color: '#b8d8ee', gloss: 0.8 }, tag: 'pop' }); m.ball({ at: [x - r * 0.35, y + r * 0.4, z + r * 0.75], r: r * 0.17, mat: { color: '#ffffff', glow: 1, gloss: 0 }, over: 'pop', noShadow: true }); } });
  return m;
}
