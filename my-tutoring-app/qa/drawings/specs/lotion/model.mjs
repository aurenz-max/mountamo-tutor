/** A pump bottle. Centimetres divided by five. */
import { rect, round, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube, cushion } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse, heartOf } from '../../kit/laid.mjs';

export const view = facing(1.8, { up: 1.1, side: 1.5 });

export function build() {
  const m = new Laid(), body = paint('#e9a5b8', 0.55), white = paint('#e8ebef', 0.55), S = 6;
  m.part('bottle', () => cushion(m, { x: [-0.85, 0.85], y: [0, 2.35], z: [-0.55, 0.55], sq: 5, edge: 9, mat: body, rows: 30 }));
  m.part('label', () => { mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: 21 }, (_, j) => { const u = -0.62 + (j / 20) * 1.24; return [u, 0.55 + i * 0.15, 0.555 * (1 - (Math.abs(u) / 0.85) ** 5) ** 0.2 + 0.006]; })), { mat: white, ring: false, noShadow: true }); m.flat(ellipse(0, 1.28, 0.26, 0.3), 0.575, paint('#c8406a', 0.3)); m.flat(heartOf(0, 1.27, 0.15), 0.58, white); for (const [y, w] of [[0.84, 0.38], [0.7, 0.24]]) m.flat(round(rect(-w, y - 0.03, w, y + 0.03), 0.03), 0.575, paint('#9aa3ae', 0.2)); });
  m.part('pump', () => { m.lathe({ line: [[0.4, 2.3], [0.42, 2.36], [0.42, 2.62], [0.36, 2.68], [0.13, 2.7], [0.11, 3.05]], n: 44, mat: white }); for (let i = 0; i < 9; i++) { const a = rad(20 + i * 17); m.hose({ pts: [[0.425 * Math.cos(a), 2.38, 0.425 * Math.sin(a)], [0.425 * Math.cos(a), 2.6, 0.425 * Math.sin(a)]], r: 0.012, mat: paint('#a9b2bd', 0.3), noShadow: true }); } tube(m, smooth([[0.1, 3.16, 0], [-0.4, 3.18, 0.05], [-0.8, 3.12, 0.1], [-0.92, 2.95, 0.12]], 16), (t) => 0.13 - 0.04 * t, white, { n: 20 }); m.lathe({ line: [[0.3, 3.05], [0.32, 3.1], [0.32, 3.24], [0.26, 3.3], [0.001, 3.31]], n: 40, mat: white }); });
  return m;
}
