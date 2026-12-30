/** Curry and rice, side by side in a wide bowl. Centimetres divided by four. */
import { paint } from '../../kit/materials.mjs';
import { cushion, mesh, oval, smooth, turned } from '../../kit/shapes.mjs';
import { blade } from '../../kit/everyday.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.2, 5.2, 8], to: [0, 0.42, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), rnd = dice(6), sauce = { color: '#d07a14', gloss: 0.75 }, bits = [['#c96a2a', 0.3], ['#e8a13c', 0.35], ['#8f3f16', 0.3]].map(([c, g]) => paint(c, g)), pea = paint('#5aa83a', 0.4);
  m.part('bowl', () => turned(m, smooth([[0.001, 0], [1.0, 0], [1.4, 0.14], [2.08, 0.56], [2.1, 0.64], [2.0, 0.64], [1.4, 0.3], [0.001, 0.2]], 30), { n: 84, mat: { color: '#1f8a8a', gloss: 0.8 } }));
  m.part('curry', () => { mesh(m, [[0.001, 0.62], [0.9, 0.62], [1.6, 0.6], [1.83, 0.54]].map(([r, y]) => Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 6.2832; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: sauce, both: true, noShadow: true });
    for (let i = 0; i < 17; i++) { const a = -1.35 + 2.75 * rnd(), r = 0.45 + 1.05 * Math.sqrt(rnd()), x = 0.12 + r * Math.cos(a), z = r * Math.sin(a), s = 0.17 + 0.08 * rnd(); cushion(m, { x: [x - s, x + s], y: [0.55, 0.62 + s * 1.05], z: [z - s * 0.9, z + s * 0.9], sq: 4, edge: 3, mat: bits[i % 3], n: 22, rows: 10 }); }
    for (let i = 0; i < 14; i++) { const a = -1.3 + 2.6 * rnd(), r = 0.35 + 1.2 * rnd(); m.ball({ at: [0.15 + r * Math.cos(a), 0.68, r * Math.sin(a)], r: 0.075, mat: pea, noShadow: true }); } });
  m.part('rice', () => { oval(m, [-0.78, 0.68, 0.0], [0.98, 0.62, 1.32], paint('#dcdad2', 0.1), { n: 48, rows: 24 }); for (let i = 0; i < 150; i++) { const a = rnd() * 6.283, e = 0.12 + 1.4 * rnd(), c = Math.cos(e), x = -0.78 + 0.99 * c * Math.cos(a), y = 0.68 + 0.63 * Math.sin(e), z = 1.33 * c * Math.sin(a), w = rnd() * 6.28; if (z < -0.6) continue; m.hose({ pts: [[x, y, z], [x + 0.08 * Math.cos(w), y + 0.015, z + 0.08 * Math.sin(w)]], r: 0.032, mat: paint('#f3f1ea', 0.3), noShadow: true }); } });
  m.part('leaves', () => { for (const d of [35, 160, 275]) blade(m, [0.75, 0.86, 0.35], d, { out: t => 0.38 * t, rise: t => 0.14 * Math.sin(t * 2.6), wide: t => 0.12 * Math.sin(Math.PI * Math.min(0.99, t + 0.01)) ** 0.8, mat: paint('#3c8f2c', 0.4) }); });
  return m;
}
