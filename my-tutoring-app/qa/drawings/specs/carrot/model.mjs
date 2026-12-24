/** A carrot with its green tops. Decimetres times two. */
import { Model, add, at, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { seen, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.2, 4.2, 7.4], to: [0.1, 0.3, 0], fov: 27, size: 1000 };
const line = smooth([[0.001, -1.75], [0.04, -1.7], [0.1, -1.4], [0.2, -0.85], [0.31, -0.2], [0.4, 0.35], [0.42, 0.55], [0.3, 0.7], [0.12, 0.73], [0.001, 0.72]], 56);

export function build() {
  const m = new Model(), rnd = dice(17), green = paint('#3f8a22', 0.15), greens = [paint('#4b9a28', 0.12), paint('#357a1c', 0.12), paint('#5fae35', 0.12)];
  m.move(at(-0.45, 0.42, 0.25, -68), () => {
    m.part('root', () => {
      turned(m, line, { k: (a, y) => 1 + 0.014 * Math.sin(y * 23 + Math.sin(a)) + 0.012 * Math.sin(3 * a), mat: { color: '#d8620a', gloss: 0.36 }, tag: 'root' });
      for (let i = 0; i < 22; i++) { const y = -1.35 + i * 0.085, a = i * 2.4, k = Math.max(1, line.findIndex(q => q[1] >= y)), r = line[k][0] * 1.012, w = 0.35 + 0.5 * rnd(), on = (b) => [r * Math.cos(b), y + 0.012 * Math.sin(b * 5), r * Math.sin(b)]; if (!seen(m, view, on(a), [Math.cos(a), 0, Math.sin(a)])) continue; m.hose({ pts: Array.from({ length: 7 }, (_, q) => on(a + (q / 6 - 0.5) * w)), r: 0.011, mat: paint('#8f3a05', 0.1), over: 'root', noShadow: true }); }
    });
    m.part('tops', () => { for (let i = 0; i < 7; i++) {
      const s = (i - 3) / 3, tag = `stem${i}`, end = [s * 0.75, 1.95 - 0.22 * Math.abs(s) + 0.1 * (i % 2), 0.3 * Math.cos(i * 2.1)], pts = smooth([[s * 0.1, 0.66, 0], [s * 0.26, 1.2, end[2] * 0.6], end], 12);
      tube(m, pts, (t) => 0.036 - 0.018 * t, green, { n: 10, over: 'root', tag });
      const faces = greens.map(() => []);
      pts.forEach((p, k) => { if (k < 4) return; for (const side of [-1, 1]) for (const f of [0.5, 1]) { const L = 0.13 + 0.1 * Math.sin(((k - 3) / 10) * Math.PI), n = unit([rnd() * 0.7 - 0.6, rnd() * 0.6 - 0.1, 1.1]), u = unit(cross(cross(n, [side * 0.85, 0.65, 0]), n)), v = cross(n, u), c = add(p, u, L * f * 1.5); faces[Math.floor(rnd() * 3)].push({ kind: 'cap', holes: [], n: m.dir(n), p: [[-1, 0], [-0.4, 0.36], [0.3, 0.4], [1, 0], [0.3, -0.4], [-0.4, -0.36]].map(([e, g]) => m.point(add(add(c, u, e * L), v, g * L))) }); } });
      faces.forEach((f, k) => f.length && m.keep({ faces: f, mat: greens[k], over: tag }));
    } });
  });
  return m;
}
export { views } from './views.mjs';
