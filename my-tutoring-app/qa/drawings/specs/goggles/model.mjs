/** Safety goggles, seen from the front and a little above. */
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.6, 2.8, 8.6], to: [0, 0.35, -0.45], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), blue = paint('#1d6fc4', 0.6), dark = paint('#1c2b45', 0.25), glass = { color: '#9fd2e8', gloss: 0.95 }, shine = { color: '#ffffff', glow: 0.9, gloss: 0 };
  const bend = ([x, y], d = 0) => [x, y, -0.2 * x * x + d], edge = (k) => smooth([[-1.55, 0.75], [-0.8, 0.98], [0, 0.95], [0.8, 0.98], [1.55, 0.75], [1.68, 0.3], [1.5, -0.2], [0.95, -0.42], [0.42, -0.28], [0, 0.08], [-0.42, -0.28], [-0.95, -0.42], [-1.5, -0.2], [-1.68, 0.3]], 90, true).map(([x, y]) => [x * k, 0.32 + (y - 0.32) * k]);
  m.part('strap', () => { const l = smooth([[-1.68, -0.62], [-1.75, -1.3], [-1.2, -2.3], [0, -2.7], [1.2, -2.3], [1.75, -1.3], [1.68, -0.62]], 60); mesh(m, l.map(([x, z]) => [0.16, 0.34, 0.52].map(y => [x, y + 0.5 * Math.max(0, (-0.6 - z) / 2.1), z])), { mat: dark, ring: false }); });
  m.part('sides', () => mesh(m, [edge(1), edge(1.04)].map((r, i) => r.map(p => { const q = bend(p, 0); return [q[0], q[1], q[2] - (i ? 0.55 : 0)]; })), { mat: paint('#5fa9cc', 0.7), both: true }));
  m.part('lens', () => { const p = edge(1); mesh(m, Array.from({ length: 12 }, (_, i) => p.map(([x, y]) => { const k = Math.max(0.002, i / 11); return bend([x * k, 0.32 + (y - 0.32) * k], 0.02); })), { mat: glass, both: true }); for (const [a, w] of [[-1.1, 0.24], [-0.72, 0.09], [0.72, 0.2]]) mesh(m, Array.from({ length: 6 }, (_, i) => { const t = i / 5, y = 0.05 + 0.66 * t; return [0, 1].map(v => bend([a + 0.22 * t + w * v, y], 0.05)); }), { mat: shine, ring: false, noShadow: true }); });
  m.part('frame', () => { tube(m, edge(1).map(p => bend(p, 0.03)), 0.12, blue, { n: 18, loop: true }); for (const s of [-1, 1]) m.box({ x: [s > 0 ? 1.6 : -1.84, s > 0 ? 1.84 : -1.6], y: [0.08, 0.6], z: [-0.85, -0.48], bevel: 0.05, mat: blue }); });
  return m;
}
