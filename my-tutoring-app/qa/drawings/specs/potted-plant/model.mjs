/** A plant in a clay pot. */
import { circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { blade } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 3.2, 10], to: [0, 1.9, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), clay = paint('#b8602f', 0.2), g = ['#2f8a3c', '#3fa04a', '#24742f'].map(c => paint(c, 0.4));
  m.part('soil', () => { m.lathe({ line: [[0.95, 1.05], [0.7, 1.2], [0.001, 1.25]], n: 40, mat: paint('#4a3220', 0.03) }); });
  m.part('pot', () => { m.lathe({ line: [[0.66, 0], [0.7, 0.04], [0.92, 0.95]], n: 60, mat: clay }); mesh(m, [[0.94, 0.9], [1.06, 0.93], [1.06, 1.18], [1.0, 1.22], [0.92, 1.18]].map(([r, y]) => circle(r, 60).map(([x, z]) => [x, y, z])), { mat: clay, both: true }); m.lathe({ line: [[0.93, 1.12], [0.7, 1.2], [0.001, 1.25]], n: 40, mat: paint('#4a3220', 0.03) }); });
  m.part('leaves', () => { const all = [...Array.from({ length: 9 }, (_, i) => [i * 40 + 10, 1.7, 1.0]), ...Array.from({ length: 8 }, (_, i) => [i * 45 + 30, 1.45, 1.85]), ...Array.from({ length: 5 }, (_, i) => [i * 72, 0.85, 2.35])].sort((a, b) => Math.sin(rad(a[0])) * a[1] - Math.sin(rad(b[0])) * b[1]); all.forEach(([d, R, H], i) => { const s = { out: t => R * t ** 1.25, rise: t => H * Math.sin(t * 2.0) }; blade(m, [0, 1.15, 0], d, { ...s, wide: t => 0.035 + 0.4 * Math.max(0, Math.sin(Math.PI * Math.max(0, (t - 0.25) / 0.752))) ** 0.75, cup: 0.35, mat: g[i % 3], n: 18 }); if (Math.sin(rad(d)) > -0.5) m.hose({ pts: [0.3, 0.5, 0.7, 0.9].map(t => [s.out(t) * Math.cos(rad(d)), 1.165 + s.rise(t), s.out(t) * Math.sin(rad(d)) + 0.01]), r: 0.014, mat: paint('#9ad07c', 0.2), noShadow: true }); }); });
  m.part('pot', () => { const rim = [[0.94, 0.9], [1.06, 0.93], [1.06, 1.18], [1.0, 1.22]]; mesh(m, rim.map(([r, y]) => Array.from({ length: 41 }, (_, j) => { const a = (j / 40) * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: clay, ring: false }); });
  return m;
}
