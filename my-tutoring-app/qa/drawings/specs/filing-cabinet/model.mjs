/** A filing cabinet, its middle drawer a little open. */
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4.6, 3.8, 9], to: [0, 1.6, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), body = paint('#6d7f95', 0.4), front = paint('#8da0b6', 0.45), W = 1.0, D = 0.9;
  m.part('cabinet', () => m.box({ x: [-W, W], y: [0, 3.3], z: [-D, D], bevel: 0.04, mat: body }));
  const drawer = (y, out) => { if (out) { m.box({ x: [-W + 0.1, W - 0.1], y: [y + 0.08, y + 0.72], z: [D, D + out], mat: paint('#4d5c6e', 0.2) }); ['#e0b64a', '#d8d2c0', '#58a0d8', '#e0b64a', '#cf6a5a'].forEach((c, i) => m.box({ x: [-W + 0.16, W - 0.16], y: [y + 0.4, y + 0.9 - 0.04 * (i % 2)], z: [D + 0.06 + i * 0.12, D + 0.1 + i * 0.12], mat: paint(c, 0.1) })); }
    m.box({ x: [-W + 0.06, W - 0.06], y: [y, y + 0.96], z: [D + out, D + out + 0.07], bevel: 0.03, mat: front }); m.box({ x: [-0.32, 0.32], y: [y + 0.62, y + 0.82], z: [D + out + 0.07, D + out + 0.1], bevel: 0.01, mat: paint('#ebe7d8', 0.1) }); tube(m, smooth([[-0.3, y + 0.38, D + out + 0.07], [-0.26, y + 0.36, D + out + 0.2], [0.26, y + 0.36, D + out + 0.2], [0.3, y + 0.38, D + out + 0.07]], 16), 0.045, M.chrome, { n: 12, up: [0, 1, 0] }); };
  m.part('drawers', () => { drawer(0.08, 0); drawer(1.12, 0.7); drawer(2.2, 0); });
  return m;
}
