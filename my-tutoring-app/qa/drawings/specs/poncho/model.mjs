/** A wool poncho: one striped cloth with an opening for the head and a fringe. Decimetres divided by two. */
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(-0.15, { up: 1.2, side: 1, far: 10 }), ground = false;
const C = { r: '#b8231f', o: '#e07a1c', y: '#ecc13c', g: '#1c8a6a', b: '#1b5aa8', w: '#e8e2d4' }, bands = 'rrywrbbyorrgwgrrobyw'.split(''), dark = paint('#4a0f0d', 0.03);

export function build() {
  const m = new Laid(), top = (x) => 1.34 - 0.27 * Math.abs(x) ** 1.4, wide = 1.95, low = (x) => -1.3 + 0.5 * (Math.abs(x) / wide) ** 2;
  const z = (x, v) => 0.36 * Math.sqrt(Math.max(0, 1 - (x / 2.15) ** 2)) + 0.05 * Math.sin(x * 7) * v, on = (u, v) => { const k = 0.8 + 0.2 * v ** 0.6, x = u * wide * k, t = top(x); return [x, t + (low(x) - t) * v, z(x, v)]; };
  m.part('inside', () => m.ext({ pts: Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 6.2832; return [0.34 * Math.cos(a), 1.28 + 0.13 * Math.sin(a)]; }), from: -0.1, to: 0, mat: dark }));
  // Each stripe is its own band of wool.
  m.part('cloth', () => bands.forEach((c, k) => { mesh(m, Array.from({ length: 4 }, (_, i) => Array.from({ length: 57 }, (_, j) => { const u = j / 28 - 1, v = (k + i / 3) / bands.length, p = on(u, v), neck = Math.abs(p[0]) < 0.34 ? 1.28 - 0.42 * Math.sqrt(1 - (p[0] / 0.34) ** 2) : 9; return [p[0], Math.min(p[1], neck), p[2]]; })), { mat: paint(C[c], 0.04), ring: false }); }));
  m.part('pattern', () => { const pts = (v, h, n) => Array.from({ length: n * 2 + 1 }, (_, i) => { const u = (i / n - 1) * 0.985, p = on(u, v + (i % 2 ? h : -h)); return [p[0], p[1], p[2] + 0.02]; }); m.hose({ pts: pts(0.325, 0.016, 17), r: 0.02, mat: paint('#f0e3b0', 0.05), noShadow: true }); m.hose({ pts: pts(0.625, 0.03, 13), r: 0.024, mat: paint('#f0e3b0', 0.05), noShadow: true }); });
  m.part('collar', () => tube(m, Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * 0.34; return [x, 1.28 - 0.42 * Math.sqrt(Math.max(0, 1 - (x / 0.34) ** 2)), 0.38 - 0.25 * (x / 0.34) ** 4]; }), 0.045, paint('#e8e2d4', 0.05), { n: 10 }));
  m.part('fringe', () => { for (let i = 0; i <= 46; i++) { const p = on((i / 23 - 1) * 0.99, 1); m.hose({ pts: [p, [p[0] + 0.02 * Math.sin(i * 2), p[1] - 0.13, p[2] + 0.02], [p[0] + 0.03 * Math.sin(i * 3), p[1] - 0.27, p[2]]], r: 0.022, mat: paint(i % 2 ? '#e8e2d4' : '#d9c9a4', 0.03), noShadow: true }); } });
  return m;
}
