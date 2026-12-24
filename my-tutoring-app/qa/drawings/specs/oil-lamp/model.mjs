/** A clay lamp. Centimetres divided by three. */
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh } from '../../kit/shapes.mjs';
import { flame } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 3.6, 8.4], to: [0, 0.7, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), clay = paint('#b0522a', 0.3), N = 64, lip = (a) => 1 + 0.55 * Math.exp(-(((a - Math.PI) / 0.42) ** 2));
  const ring = (r, y, k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = r * (1 + (lip(a) - 1) * k); return [q * Math.cos(a), y, q * Math.sin(a)]; });
  m.part('lamp', () => {
    mesh(m, smooth([[0.001, 0.22, 0], [0.7, 0.24, 0.3], [1.1, 0.5, 0.8], [1.3, 0.86, 1]], 14).map(q => ring(...q)), { mat: paint('#7a3216', 0.1), flip: true });
    mesh(m, [[0.001, 0.62, 0.7], [0.6, 0.62, 0.7], [1.14, 0.62, 0.72]].map(q => ring(...q)), { mat: { color: '#d79a24', gloss: 0.9 }, both: true, noShadow: true });
    mesh(m, smooth([[0.001, 0, 0], [0.62, 0, 0], [0.72, 0.1, 0.1], [1.05, 0.32, 0.6], [1.32, 0.66, 0.95], [1.4, 0.88, 1], [1.36, 0.94, 1], [1.28, 0.9, 1]], 34).map(q => ring(...q)), { mat: clay });
  });
  m.part('pattern', () => { for (let i = 0; i < 13; i++) { const a = 0.12 * Math.PI + (i / 12) * 0.68 * Math.PI, q = 1.37 * lip(a); m.ball({ at: [q * Math.cos(a), 0.72, q * Math.sin(a)], r: 0.055, mat: paint('#e8c04a', 0.4), noShadow: true }); } });
  m.part('wick', () => m.hose({ pts: smooth([[-0.9, 0.66, 0], [-1.5, 0.78, 0], [-1.92, 1.0, 0]], 10), r: 0.065, mat: paint('#e4d9c0', 0.1) }));
  m.part('flame', () => flame(m, [-1.95, 0.98, 0], 1.35));
  return m;
}
