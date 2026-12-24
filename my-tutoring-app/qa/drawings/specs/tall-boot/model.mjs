/** A leather boot. Decimetres; it points left. */
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.6, 3.6, 8.6], to: [-0.2, 1.4, 0], fov: 22, size: 850 };

export function build() {
  const m = new Laid(), N = 72, hide = paint('#93491d', 0.5), dark = paint('#4a2410', 0.35), seam = paint('#e6b25e', 0.2);
  const S = smooth([[0.3, 0.6, -1.55, 0.36], [0.42, 0.66, -1.6, 0.42], [0.62, 0.66, -1.42, 0.42], [0.86, 0.62, -0.95, 0.4], [1.08, 0.58, -0.5, 0.37], [1.4, 0.56, -0.26, 0.36], [1.9, 0.66, -0.3, 0.41], [2.5, 0.78, -0.4, 0.48], [3.0, 0.82, -0.46, 0.52]], 64), ring = ([y, b, f, w], k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), mid = Math.max(b - 0.5, (b + f) / 2), r = c > 0 ? b - mid : mid - f; return [mid + r * k * Math.sign(c) * Math.abs(c) ** 0.95, y - (y > 2.4 ? 0.22 * (y - 2.4) * Math.abs(Math.sin(a)) ** 2 * 1.4 : 0), w * k * Math.sin(a)]; });
  m.part('inside', () => mesh(m, [64, 52, 40].map(i => ring(S[i], 0.93)), { mat: paint('#3a1c0c', 0.1), flip: true, both: true }));
  m.part('sole', () => { m.ext({ pts: [[0.12, 0], [0.62, 0], [0.7, 0.34], [0.05, 0.34]], from: -0.33, to: 0.33, bevel: 0.03, mat: dark }); m.ext({ pts: ring([0, 0.7, -1.68, 0.42]).map(([x, , z]) => [x, -z]).reverse(), axis: 'y', from: 0.24, to: 0.34, bevel: 0.02, mat: dark }); });
  m.part('boot', () => mesh(m, S.map(s => ring(s)), { mat: hide }));
  m.part('seams', () => { m.hose({ pts: ring(S[62], 1.01).slice(0, 37), r: 0.022, mat: seam, noShadow: true }); });
  m.part('loops', () => { for (const s of [1]) tube(m, smooth([[-0.05, 2.62, s * 0.5], [0.05, 3.0, s * 0.58], [0.3, 3.0, s * 0.58], [0.38, 2.62, s * 0.5]], 14), 0.05, dark, { n: 10, flat: 0.5 }); });
  return m;
}
