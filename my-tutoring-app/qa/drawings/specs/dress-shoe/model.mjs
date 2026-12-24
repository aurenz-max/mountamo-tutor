/** A lace-up leather shoe; it points left. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.4, 3.6, 8.6], to: [-0.3, 0.6, 0], fov: 22, size: 850 };

export function build() {
  const m = new Laid(), N = 72, hide = paint('#8a4a1e', 0.65), sole = paint('#2c1a10', 0.35), lace = paint('#2a1a12', 0.2);
  // [height, heel, toe, half width]; the top is open.
  const S = smooth([[0.2, 1.3, -1.9, 0.5], [0.34, 1.36, -1.95, 0.56], [0.52, 1.36, -1.78, 0.55], [0.64, 1.34, -1.3, 0.51], [0.77, 1.31, -0.75, 0.47], [0.88, 1.3, -0.38, 0.44], [0.96, 1.31, -0.1, 0.42]], 44), ring = ([y, b, f, w], k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), mid = Math.max(b - 0.5, (b + f) / 2), r = c > 0 ? b - mid : mid - f; return [mid + r * k * Math.sign(c) * Math.abs(c) ** 0.94, y + (y > 1 ? 0.35 * (y - 1) * Math.max(0, -c) - 0.7 * (y - 1) * Math.sin(a) ** 2 : 0), w * k * Math.sin(a)]; });
  m.part('inside', () => mesh(m, [44, 34, 24].map(i => ring(S[i], 0.92)), { mat: paint('#c99a62', 0.1), flip: true, both: true }));
  m.part('sole', () => { m.ext({ pts: rect(0.5, 0, 1.36, 0.2).map(([x, y]) => [x, y]), from: -0.45, to: 0.45, bevel: 0.03, mat: sole }); m.ext({ pts: ring([0, 1.4, -2.02, 0.6]).map(([x, , z]) => [x, -z]).reverse(), axis: 'y', from: 0.12, to: 0.24, bevel: 0.03, mat: sole }); });
  m.part('shoe', () => mesh(m, S.map(s => ring(s)), { mat: hide }));
  m.part('laces', () => { for (let i = 0; i < 4; i++) { const s = S[26 + i * 5], w = 0.2 + 0.015 * i, x = s[2] + 0.12, y = s[0] + 0.09 + 0.02 * i; m.hose({ pts: [[x + 0.06, y - 0.09, w + 0.05], [x, y, 0.1], [x, y, -0.1], [x + 0.06, y - 0.09, -w - 0.05]], r: 0.036, mat: lace }); } });
  return m;
}
