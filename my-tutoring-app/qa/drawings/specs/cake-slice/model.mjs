/** A slice of cake. */
import { at, circle, sub, dot, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-5.2, 4.4, 7.5], to: [0, 0.9, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), wedge = (k) => [[-1.75 * k, 0], ...arc(-1.75, 0, 3.3, -23, 23, 14).map(([x, y]) => [x, y])], S = [paint('#dda953', 0.06), paint('#eee6d8', 0.35), paint('#c8283a', 0.5)];
  const layer = (y0, y1, mat, b = 0.02) => m.ext({ pts: wedge(1), axis: 'y', from: y0, to: y1, bevel: b, mat });
  m.part('plate', () => turned(m, smooth([[0.001, 0], [1.4, 0], [2.0, 0.08], [2.3, 0.2], [2.27, 0.24], [1.9, 0.14], [0.001, 0.1]], 24), { n: 72, mat: { color: '#6f9fd0', gloss: 0.8 } }));
  m.move(at(0, 0.1, 0), () => {
    m.part('cake', () => layer(0, 0.5, S[0])); m.part('cream', () => layer(0.5, 0.62, S[1], 0.03)); m.part('jam', () => layer(0.62, 0.7, S[2])); m.part('cake', () => layer(0.7, 1.2, S[0])); m.part('icing', () => layer(1.2, 1.42, S[1], 0.05));
    m.part('swirl', () => { for (const [r, y] of [[0.36, 1.45], [0.27, 1.56], [0.17, 1.65]]) tube(m, circle(r * 0.75, 30).map(([x, z]) => [0.85 + x, y, z]), r * 0.42, S[1], { n: 14, loop: true, up: [0, 1, 0] }); });
    m.part('strawberry', () => m.move(at(0.85, 1.62, 0), () => { turned(m, smooth([[0.001, 0.72], [0.12, 0.66], [0.27, 0.42], [0.33, 0.16], [0.24, 0], [0.001, -0.04]], 24).reverse(), { n: 48, mat: paint('#cf1c2a', 0.7) }); for (let i = 0; i < 26; i++) { const row = Math.floor(i / 7), y = 0.1 + row * 0.15, r = [0.325, 0.325, 0.265, 0.17][row], a = ((i % 7) + (row % 2) / 2) * 0.55 + 0.2, n = [Math.cos(a), 0.2, Math.sin(a)]; if (dot(unit(n), unit(sub(view.from, [0.85, 1.9, 0]))) < 0.25) continue; m.ball({ at: [r * Math.cos(a), y, r * Math.sin(a)], r: 0.022, mat: paint('#f0cf6a', 0.3), noShadow: true }); } }));
  });
  return m;
}
