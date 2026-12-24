/** Spaghetti and meatballs. */
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, turned, oval } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { blade } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 5.2, 8], to: [0, 0.4, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), rnd = dice(12), pasta = ['#e6bf5a', '#d9ab42', '#efcf78'].map(c => paint(c, 0.4)), top = (r) => 0.35 + 0.75 * Math.sqrt(Math.max(0, 1 - (r / 1.5) ** 2));
  m.part('plate', () => turned(m, smooth([[0.001, 0], [0.9, 0], [1.3, 0.1], [2.0, 0.34], [2.02, 0.4], [1.94, 0.4], [1.3, 0.2], [0.001, 0.16]], 30), { n: 84, mat: { color: '#c9d2de', gloss: 0.8 } }));
  m.part('noodles', () => { turned(m, Array.from({ length: 10 }, (_, i) => [Math.max(0.001, 1.5 * Math.cos((i / 9) * (Math.PI / 2))), 0.2 + 0.72 * Math.sin((i / 9) * (Math.PI / 2))]), { n: 48, mat: paint('#c2953a', 0.2) }); for (let i = 0; i < 95; i++) { const cx = (rnd() - 0.5) * 1.7, cz = (rnd() - 0.5) * 1.7, r = 0.35 + 0.65 * rnd(), a0 = rnd() * 6.3, L = 1.6 + 2.6 * rnd(); m.hose({ pts: Array.from({ length: 14 }, (_, k) => { const a = a0 + (L * k) / 13; let x = cx + r * Math.cos(a), z = cz + r * 0.8 * Math.sin(a); const q = Math.hypot(x, z), f = q > 1.6 ? 1.6 / q : 1; x *= f; z *= f; return [x, Math.max(0.24, top(Math.min(1.5, q * f)) + 0.0 + 0.0012 * i), z]; }), r: 0.05, mat: pasta[i % 3], noShadow: true }); } });
  m.part('sauce', () => mesh(m, Array.from({ length: 12 }, (_, i) => Array.from({ length: 60 }, (_, j) => { const a = (j / 60) * 2 * Math.PI, r = Math.max(0.001, (1 - i / 11)) * (0.95 + 0.14 * Math.sin(3 * a) + 0.1 * Math.sin(5 * a + 1)); return [r * Math.cos(a), top(r) + 0.1 + 0.1 * Math.sqrt(i / 11), r * Math.sin(a)]; })), { mat: { color: '#b3200f', gloss: 0.7 } }));
  m.part('meatballs', () => { for (const [x, z, r] of [[-0.4, -0.35, 0.3], [0.45, -0.2, 0.32], [-0.05, 0.4, 0.34]]) oval(m, [x, 1.4, z], [r, r * 0.9, r], { color: '#7a3a1c', gloss: 0.35 }, { n: 32, rows: 18, shape: ([a, b, c]) => [a + 0.02 * Math.sin(b * 23 + c * 19), b + 0.02 * Math.sin(a * 21), c + 0.02 * Math.sin(a * 25 + b * 17)] }); });
  m.part('basil', () => { for (const d of [20, 150]) blade(m, [0.02, 1.62, 0.0], d, { out: t => 0.55 * t, rise: t => 0.16 * Math.sin(t * 2.6), wide: t => 0.17 * Math.sin(Math.PI * Math.min(0.99, t + 0.01)) ** 0.8, mat: paint('#3c8f2c', 0.4) }); });
  return m;
}
