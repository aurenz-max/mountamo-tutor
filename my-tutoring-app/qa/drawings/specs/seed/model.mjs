/** Three sunflower seeds, striped black and white, lying flat. Centimetres. */
import { turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.8, 7.2, 6.4], to: [0, 0.2, 0.05], fov: 24, size: 900 };
// Half its width from the narrow end, where it sat in the flower, to the round end.
const half = smooth([[0.13], [0.3], [0.5], [0.66], [0.72], [0.66], [0.48], [0.02]], 40).map(q => Math.max(0.01, q[0]));

export function build() {
  const m = new Laid(), black = paint('#262a31', 0.35), pale = paint('#e6dfcf', 0.3);
  for (const [x, z, deg] of [[-0.95, -0.35, 18], [0.95, -0.5, -28], [0.1, 0.72, 74]]) m.move(turnY(deg).setPosition(x, 0.27, z), () => m.part('seed', () => {
    const on = (i, a, k = 1) => [half[i] * k * Math.sin(a), half[i] * 0.42 * k * Math.cos(a), -1.15 + (2.3 * i) / 40];
    mesh(m, half.map((_, i) => Array.from({ length: 56 }, (_, j) => on(i, (j / 56) * 6.2832))), { mat: black });
    for (const a of [-1.2, -0.62, 0, 0.62, 1.2]) mesh(m, Array.from({ length: 37 }, (_, q) => { const i = q + 1, w = 0.12 * Math.sin(Math.PI * (0.08 + 0.88 * (q / 36))) ** 0.6; return [-1, 0, 1].map(v => on(i, a + v * w, 1.015)); }), { mat: pale, ring: false, noShadow: true });
  }));
  return m;
}
