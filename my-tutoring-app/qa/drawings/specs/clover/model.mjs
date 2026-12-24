/** A clover with four heart-shaped leaves. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { Laid, facing, heartOf } from '../../kit/laid.mjs';

export const view = facing(-0.1, { up: 1.2, side: 1.2 }), ground = false;

export function build() {
  const m = new Laid(), green = paint('#2c9a38', 0.25), pale = paint('#7fd06c', 0.15), dark = paint('#1d7029', 0.15);
  m.part('stem', () => tube(m, smooth([[0, 0.3, -0.08], [0.12, -0.6, -0.1], [0.45, -1.4, 0], [0.75, -1.85, 0.05]], 30), (t) => 0.07 + 0.03 * t, paint('#3b9a35', 0.2), { n: 16 }));
  m.part('leaves', () => { for (const [i, a] of [135, 45, -45, -135].entries()) m.move(at(0, 0.35, 0.02 * i, a - 90), () => {
    const h = heartOf(0, 0, 0.62, 80).map(([x, y]) => [x, y + 0.72]), S = (p, k) => { const x = p[0] * k, y = 0.6 + (p[1] - 0.6) * k; return [x, y, 0.16 * Math.abs(x) + 0.1 * y]; };
    mesh(m, Array.from({ length: 10 }, (_, r) => h.map(p => S(p, Math.max(0.002, r / 9)))), { mat: green, both: true });
    const up = (p) => [p[0], p[1], 0.16 * Math.abs(p[0]) + 0.1 * p[1] + 0.02];
    tube(m, smooth([[0, 0.08], [0, 0.5], [0, 0.92]], 14).map(up), (t) => 0.022 * (1 - 0.6 * t), dark, { n: 8, noShadow: true });
    const band = [[-0.44, 0.74], [-0.22, 0.6], [0, 0.52], [0.22, 0.6], [0.44, 0.74]]; tube(m, smooth(band, 24).map(up), 0.045, pale, { n: 8, flat: 0.3, noShadow: true });
  }); });
  return m;
}
