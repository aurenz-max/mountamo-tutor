/** A Diwali lamp: a painted clay dish with oil and a burning wick, set on flower petals. Centimetres divided by three. */
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';
import { flame } from '../../kit/everyday.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 4.4, 8.6], to: [0, 0.85, 0], fov: 25, size: 900 };

export function build() {
  const m = new Laid(), N = 72, rnd = dice(5), clay = paint('#b0422a', 0.35), gold = paint('#f0c23c', 0.35), pink = paint('#d6397a', 0.3), white = paint('#efe9df', 0.3), petals = ['#f08a1c', '#f6b32c', '#e8641a'].map(c => paint(c, 0.08));
  const tip = (a) => 1 + 0.42 * Math.exp(-(((a - Math.PI / 2) / 0.36) ** 2)), ring = (r, y, k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 6.28318, q = r * (1 + (tip(a) - 1) * k); return [q * Math.cos(a), y, q * Math.sin(a)]; });
  m.part('petals', () => { const list = Array.from({ length: 90 }, (_, i) => { const a = (i / 90) * 6.2832 + rnd() * 0.3, r = 1.25 + 0.85 * Math.sqrt(rnd()); return [r * Math.cos(a), r * Math.sin(a), rnd() * 6.28, i]; }).sort((p, q) => p[1] - q[1]); for (const [x, z, t, i] of list) { const c = Math.cos(t), s = Math.sin(t); mesh(m, Array.from({ length: 5 }, (_, u) => { const l = u / 4, w = 0.15 * Math.sin(Math.PI * (0.12 + 0.8 * l)); return [-1, 0, 1].map(v => [x + c * (l - 0.5) * 0.5 - s * w * v, 0.04 + 0.05 * v * v + 0.06 * l, z + s * (l - 0.5) * 0.5 + c * w * v]); }), { mat: petals[i % 3], ring: false }); } });
  m.part('lamp', () => {
    mesh(m, smooth([[0.001, 0.4, 0], [0.7, 0.44, 0.3], [1.15, 0.66, 0.8], [1.42, 0.98, 1]], 14).map(q => ring(...q)), { mat: paint('#7a2a14', 0.1), flip: true });
    mesh(m, [[0.001, 0.78, 0.7], [0.6, 0.78, 0.8], [1.22, 0.78, 0.85]].map(q => ring(...q)), { mat: { color: '#e0a428', gloss: 0.95 }, both: true, noShadow: true });
    mesh(m, smooth([[0.001, 0, 0], [0.7, 0, 0], [0.78, 0.1, 0.1], [1.14, 0.38, 0.6], [1.46, 0.78, 0.97], [1.55, 1.02, 1], [1.5, 1.08, 1], [1.41, 1.02, 1]], 34).map(q => ring(...q)), { mat: clay });
  });
  m.part('pattern', () => { const on = (a, r, y, k, o = 0.03) => { const q = (r + o) * (1 + (tip(a) - 1) * k); return [q * Math.cos(a), y, q * Math.sin(a)]; }; for (let i = 0; i < 15; i++) { const a = 0.1 + (i / 14) * 2.94; m.ball({ at: on(a, 1.44, 0.8, 0.97), r: 0.065, mat: i % 2 ? white : gold, noShadow: true }); } m.hose({ pts: Array.from({ length: 57 }, (_, i) => { const a = 0.12 + (i / 56) * 2.9; return on(a, 1.2 + 0.06 * Math.sin(i * 0.898 * 1.75), 0.5 + 0.09 * Math.sin(i * 0.898 * 1.75), 0.72); }), r: 0.03, mat: gold, noShadow: true }); for (let i = 0; i < 8; i++) { const a = 0.34 + (i / 7) * 2.46; m.ball({ at: on(a, 0.94, 0.26, 0.42), r: 0.055, mat: pink, noShadow: true }); } });
  m.part('wick', () => m.hose({ pts: smooth([[0, 0.8, 0.8], [0, 0.92, 1.45], [0, 1.16, 1.95]], 10), r: 0.075, mat: paint('#e4d9c0', 0.1) }));
  m.part('flame', () => flame(m, [0, 1.12, 1.97], 1.7));
  return m;
}
