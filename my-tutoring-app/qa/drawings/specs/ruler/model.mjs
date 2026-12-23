/** A wooden ruler. Centimetres divided by three. */
import { Model, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-1.6, 5.6, 6.4], to: [0, 0.05, 0], fov: 25, size: 1050 };
const wood = paint('#d39b4c', 0.35), ink = paint('#2a1a0c', 0.1);
// The numbers are drawn with a pen, in a box one wide and two high.
const DIGIT = { 0: [[[0.5, 0], [0.05, 0.4], [0.05, 1.6], [0.5, 2], [0.95, 1.6], [0.95, 0.4], [0.5, 0]]], 1: [[[0.2, 1.6], [0.55, 2], [0.55, 0]]], 2: [[[0.05, 1.6], [0.5, 2], [0.95, 1.55], [0.8, 1.05], [0.05, 0], [0.95, 0]]], 3: [[[0.05, 1.8], [0.5, 2], [0.9, 1.6], [0.45, 1.1], [0.95, 0.6], [0.5, 0], [0.05, 0.25]]], 4: [[[0.7, 0], [0.7, 2], [0.05, 0.65], [1, 0.65]]], 5: [[[0.9, 2], [0.15, 2], [0.1, 1.1], [0.6, 1.25], [0.95, 0.65], [0.5, 0], [0.05, 0.2]]], 6: [[[0.8, 1.95], [0.25, 1.3], [0.05, 0.6], [0.5, 0], [0.95, 0.55], [0.5, 1.1], [0.1, 0.75]]], 7: [[[0.05, 2], [0.95, 2], [0.4, 0]]], 8: [[[0.5, 1.1], [0.12, 1.55], [0.5, 2], [0.88, 1.55], [0.5, 1.1], [0.05, 0.5], [0.5, 0], [0.95, 0.5], [0.5, 1.1]]], 9: [[[0.9, 1.25], [0.5, 0.9], [0.05, 1.45], [0.5, 2], [0.9, 1.5], [0.7, 0]]] };

export function build() {
  const m = new Model(), L = 2.6, D = 0.42, H = 0.1, N = 12, step = (2 * L - 0.3) / N, X = (i) => -L + 0.15 + i * step;
  m.move(turnY(20), () => {
    m.part('ruler', () => { m.ext({ pts: round(rect(-L, -D, L, D), 0.05), axis: 'y', from: 0, to: H, bevel: 0.025, mat: wood, tag: 'ruler' });
      const line = (p, width, mat = ink, opacity = 1) => m.paint({ p: p.map(([x, y]) => [x, H, -y]), n: [0, 1, 0], mat, width, opacity });
      for (let i = 0; i < 7; i++) line(Array.from({ length: 12 }, (_, k) => [-L + 0.08 + (k / 11) * (2 * L - 0.16), -0.33 + i * 0.1 + 0.02 * Math.sin(k * 0.8 + i * 2)]), 0.01, paint('#a8702c', 0.2), 0.55);
      for (let i = 0; i <= N * 4; i++) { const x = X(i / 4), h = i % 4 === 0 ? 0.26 : i % 2 === 0 ? 0.18 : 0.11; line([[x, 0.385], [x, 0.385 - h]], i % 4 ? 0.012 : 0.02); }
      for (let i = 1; i <= N; i++) { const s = String(i), k = 0.125, w = s.length * 1.3 - 0.3; [...s].forEach((c, j) => DIGIT[c].forEach(p => line(p.map(([a, b]) => [X(i) + (a + j * 1.3 - w / 2) * k - (i === N ? 0.06 : 0), -0.2 + b * k]), 0.024))); } });
  });
  return m;
}
