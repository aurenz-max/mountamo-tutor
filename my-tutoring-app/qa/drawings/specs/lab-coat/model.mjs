/** A white lab coat with a pen in its pocket. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.8, 1.2, 10], to: [0, -0.35, 0], fov: 24, size: 800 }, ground = false;

export function build() {
  const m = new Laid(), cloth = { color: '#dde3ea', gloss: 0.06 }, fold = paint('#aab5c4', 0.05), line = paint('#8593a6', 0.05), shirt = paint('#2f7fc4', 0.08);
  const wide = (y) => 0.74 + 0.24 * Math.max(0, (0.6 - y) / 2.6), puff = (x, y) => 0.26 * Math.sqrt(Math.max(0, 1 - (x / (wide(y) * 1.03)) ** 4)) + 0.018 * Math.sin(x * 8) * Math.max(0, 0.2 - y) * 0.7;
  m.part('sleeves', () => { for (const s of [-1, 1]) { tube(m, smooth([[s * 0.6, 1.1, 0], [s * 0.98, 0.5, 0.04], [s * 1.16, -0.35, 0.09]], 18), (u) => 0.27 - 0.06 * u, cloth, { n: 28, flat: 0.8 }); tube(m, [[s * 1.12, -0.2, 0.085], [s * 1.135, -0.26, 0.088]], 0.222, line, { n: 28, flat: 0.8, ends: false, noShadow: true }); } });
  m.part('shirt', () => { mesh(m, Array.from({ length: 12 }, (_, i) => { const y = 1.42 - i * 0.09; return Array.from({ length: 9 }, (_, j) => { const x = (j / 8 - 0.5) * 0.9; return [x, y, puff(x, y) - 0.06]; }); }), { mat: shirt, ring: false }); });
  const open = (y) => 0.36 * Math.max(0, (y - 0.42) / 0.95) ** 0.85;
  const front = (s) => mesh(m, Array.from({ length: 44 }, (_, i) => { const y = 1.38 - (i / 43) * 3.5; return Array.from({ length: 17 }, (_, j) => { const u = j / 16, a = s * open(y) + (s > 0 ? -0.06 : 0.0), x = a + (s * wide(y) - a) * u, yy = Math.min(y, 1.4 - 0.3 * Math.max(0, Math.abs(x) - 0.32) * 1.4); return [x, yy, puff(x, yy) + (s > 0 ? 0.035 * Math.exp(-u * 9) : 0)]; }); }), { mat: cloth, ring: false });
  m.part('body', () => { front(-1); front(1); tube(m, Array.from({ length: 24 }, (_, i) => { const y = 0.42 - (i / 23) * 2.5; return [-0.06, y, puff(0, y) + 0.03]; }), 0.014, line, { n: 6, noShadow: true }); });
  m.part('collar', () => { for (const s of [-1, 1]) { const g = (u, v) => { const y = 1.52 - 1.06 * u, x = s * (open(Math.min(1.38, y)) - 0.02 + v * 0.36 * Math.sin(Math.PI * Math.min(1, 0.32 + u * 0.68)) ** 0.8); return [x, y - v * 0.1 * (1 - u) + (v > 0.5 && u > 0.35 && u < 0.45 ? -0.05 : 0), puff(x, y) + 0.05]; }; mesh(m, Array.from({ length: 19 }, (_, i) => Array.from({ length: 6 }, (_, j) => g(i / 18, j / 5))), { mat: { color: '#ecf0f5', gloss: 0.06 }, ring: false }); tube(m, Array.from({ length: 19 }, (_, i) => g(i / 18, 1)), 0.013, line, { n: 6, noShadow: true }); } });
  m.part('buttons', () => { for (let i = 0; i < 4; i++) { const y = 0.2 - i * 0.48; m.move(at(0.1, y, puff(0.1, y) + 0.03), () => m.ext({ pts: circle(0.065, 24), from: 0, to: 0.03, bevel: 0.01, mat: paint('#5d6c82', 0.5) })); } });
  const pocket = (x0, x1, y0, y1) => { const g = (u, v) => { const x = x0 + (x1 - x0) * u, y = y0 + (y1 - y0) * v; return [x, y, puff(x, y) + 0.03]; }; mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: 5 }, (_, j) => g(i / 8, j / 4))), { mat: { color: '#e8edf3', gloss: 0.06 }, ring: false }); tube(m, [...Array.from({ length: 6 }, (_, i) => g(0, 1 - i / 5)), ...Array.from({ length: 6 }, (_, i) => g(i / 5, 0)), ...Array.from({ length: 6 }, (_, i) => g(1, i / 5)), ...Array.from({ length: 6 }, (_, i) => g(1 - i / 5, 1))], 0.012, line, { n: 6, loop: true, noShadow: true }); };
  m.part('pen', () => { for (const [x, c] of [[0.5, '#c8202f'], [0.6, '#1d4fa8']]) m.rod([x, 0.45, puff(x, 0.5) + 0.02], [x + 0.01, 0.78, puff(x, 0.75) + 0.05], 0.026, paint(c, 0.6), { n: 14 }); });
  m.part('pockets', () => { pocket(0.4, 0.7, 0.25, 0.6); for (const s of [-1, 1]) pocket(s > 0 ? 0.28 : -0.76, s > 0 ? 0.76 : -0.28, -1.15, -0.55); });
  return m;
}
