/** Gold coins. Centimetres. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 3.0, 8], to: [0.1, 0.78, 0], fov: 22, size: 850 };
const gold = paint('#d49a14', 0.85), deep = paint('#b57c0a', 0.6), light = paint('#e6b434', 0.85);

export function build() {
  const m = new Model(), R = 0.95, T = 0.1;
  // A coin lies flat about its own middle; the face looks up.
  const coin = (tag, over) => { turned(m, [[R - 0.03, -T], [R, -T + 0.03], [R, T - 0.03], [R - 0.03, T]], { n: 120, mat: gold, k: (a) => 1 + 0.006 * Math.sin(a * 60), over, tag }); const disc = (r, h, mat, t) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: r.map(([a, b]) => m.point([a, h, b])).reverse() }], mat, over: [...over, tag, ...t], tag: `${tag}f`, noShadow: true }); disc(circle(R - 0.03, 72), T, light, []); disc(circle(R - 0.13, 72), T + 0.001, deep, [`${tag}f`]); m.solids.at(-1).tag = `${tag}g`; disc(circle(R - 0.155, 72), T + 0.002, gold, [`${tag}f`, `${tag}g`]); m.solids.at(-1).tag = `${tag}h`; const star = (k, d) => Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = (i % 2 ? 0.22 : 0.52) * k; return [r * Math.cos(a) + d, -r * Math.sin(a) + d]; }); disc(star(1.04, 0.018), T + 0.003, deep, [`${tag}f`, `${tag}g`, `${tag}h`]); m.solids.at(-1).tag = `${tag}i`; disc(star(1, 0), T + 0.004, light, [`${tag}f`, `${tag}g`, `${tag}h`, `${tag}i`]); };
  const parts = (t) => [t, `${t}f`, `${t}g`, `${t}h`, `${t}i`];
  m.part('stack', () => { const under = []; [[0.98, 0.1, -0.35, 10], [1.03, 0.3, -0.32, 50], [0.95, 0.5, -0.36, 100]].forEach(([x, y, z, a], i) => { m.move(at(x, y, z).multiply(turnY(a)), () => coin(`s${i}`, under.slice())); under.push(...parts(`s${i}`)); }); });
  m.part('coin', () => m.move(at(-0.5, 0.95, 0.35).multiply(turnY(-14)).multiply(turnX(82)), () => coin('big', [0, 1, 2].flatMap(i => parts(`s${i}`)))));
  return m;
}
