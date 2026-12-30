/** Noodle soup in a red bowl, with half an egg, greens and chopsticks. Centimetres divided by five. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, smooth, tube, vessel } from '../../kit/shapes.mjs';
import { blade } from '../../kit/everyday.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.3, 4.4, 8], to: [0, 0.8, 0], fov: 25, size: 900 };

export function build() {
  const m = new Laid(), rnd = dice(14), red = { color: '#b81c24', gloss: 0.8 }, noodle = ['#ecc766', '#dfb24c', '#f3d684'].map(c => paint(c, 0.35)), Y = 1.18;
  m.part('bowl', () => { vessel(m, { out: smooth([[0.001, 0], [0.62, 0], [0.66, 0.14], [0.74, 0.22], [1.3, 0.55], [1.62, 1.0], [1.72, 1.42]], 34), inn: smooth([[1.67, 1.42], [1.56, 1.0], [1.25, 0.65], [0.001, 0.4]], 20), mat: red, inside: paint('#e8e2d6', 0.6), n: 80 }); });
  m.part('soup', () => mesh(m, [0.001, 0.8, 1.6].map(r => Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 6.2832; return [r * Math.cos(a), Y, r * Math.sin(a)]; })), { mat: { color: '#b9702a', gloss: 0.85 }, both: true, noShadow: true }));
  m.part('noodles', () => { for (let i = 0; i < 46; i++) { const cx = -0.15 + (rnd() - 0.5) * 1.1, cz = 0.1 + (rnd() - 0.5) * 1.2, r = 0.25 + 0.5 * rnd(), a0 = rnd() * 6.3, L = 1.8 + 2.6 * rnd(); m.hose({ pts: Array.from({ length: 12 }, (_, k) => { const a = a0 + (L * k) / 11; let x = cx + r * Math.cos(a), z = cz + r * 0.8 * Math.sin(a); const q = Math.hypot(x, z), f = q > 1.4 ? 1.4 / q : 1; x *= f; z *= f; return [x, Y + 0.05 + 0.16 * Math.max(0, 1 - (Math.min(q, 1.4) / 1.4) ** 2) + 0.0018 * i, z]; }), r: 0.055, mat: noodle[i % 3], noShadow: true }); } });
  m.part('egg', () => { oval(m, [0.62, Y + 0.2, 0.35], [0.44, 0.2, 0.36], paint('#efece4', 0.5), { n: 36, rows: 18 }); oval(m, [0.62, Y + 0.33, 0.37], [0.22, 0.1, 0.19], { color: '#f0a01c', gloss: 0.7 }, { n: 28, rows: 14 }); });
  m.part('greens', () => { for (const [x, z, d] of [[-0.75, 0.45, 200], [-0.72, 0.42, 250], [-0.7, 0.4, 150]]) blade(m, [x + 0.25, Y + 0.24, z], d, { out: t => 0.62 * t, rise: t => 0.16 * Math.sin(t * 2.6), wide: t => 0.17 * Math.sin(Math.PI * Math.min(0.99, t + 0.01)) ** 0.8, mat: paint('#3c8f2c', 0.4) }); for (const [x, z] of [[0.0, 0.85], [-0.1, 0.1], [0.3, -0.35], [-0.5, -0.3], [0.15, 0.55]]) m.hose({ pts: circle(0.08, 14, x, z).map(([a, b]) => [a, Y + 0.3, b]).concat([[x + 0.08, Y + 0.3, z]]), r: 0.028, mat: paint('#6fc04a', 0.3), noShadow: true }); });
  m.part('chopsticks', () => { for (const s of [0, 1]) tube(m, [[-0.35 + s * 0.16, Y + 0.35, -0.2 + s * 0.12], [1.0 + s * 0.22, 1.98, -0.55 + s * 0.1], [2.25 + s * 0.28, 2.72, -0.9 + s * 0.08]], (u) => 0.045 + 0.03 * u, paint('#6b3a1c', 0.45), { n: 12 }); });
  return m;
}
