/** A bunch of flowers. */
import { at, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), g = paint('#3c8a3a', 0.25), paper = paint('#cdb88f', 0.1);
  m.part('stems', () => { for (let i = 0; i < 7; i++) { const s = (i - 3) / 3; m.hose({ pts: [[s * 0.2, -0.9, 0], [-s * 0.42, -2.1, 0.02 * i]], r: 0.05, mat: g }); } });
  m.part('leaves', () => { for (const d of [20, 45, 75, 105, 135, 160]) petal(m, [0, 0.05, -0.3], d, 2.0, 0.4, g, { cup: 0.3 }); });
  m.part('paper', () => { m.ext({ pts: round([[-1.35, 0.55], [1.35, 0.55], [0.26, -1.15], [-0.26, -1.15]], 0.05), from: -0.32, to: -0.28, mat: paint('#a8926a', 0.05) }); });
  const flower = (x, y, z, r, col, mid, n) => { for (let i = 0; i < n; i++) petal(m, [x, y, z], (i * 360) / n + x * 40, r, r * (n > 6 ? 0.24 : 0.44), paint(col, 0.2), { cup: 0.3, lift: 0.16, rows: 9, half: 3 }); m.move(at(x, y, z + 0.06).multiply(turnX(90)), () => turned(m, smooth([[r * 0.27, 0], [r * 0.24, 0.1], [0.001, 0.15]], 8), { n: 24, mat: paint(mid, 0.2) })); };
  m.part('flowers', () => { flower(0, 1.75, -0.1, 0.58, '#c83a78', '#f0c23a', 5); flower(-0.9, 1.35, -0.05, 0.55, '#e8b41e', '#8a4a18', 11); flower(0.92, 1.35, -0.05, 0.56, '#7d4fd0', '#f0c23a', 5); flower(-1.15, 0.62, 0.05, 0.5, '#5aa0e6', '#f0e6c0', 5); flower(1.15, 0.6, 0.05, 0.5, '#d8332f', '#f0c23a', 11); flower(0, 0.95, 0.15, 0.66, '#e9e4ea', '#e8b02a', 11); flower(-0.58, 0.32, 0.2, 0.5, '#e0609a', '#f0c23a', 5); flower(0.55, 0.25, 0.2, 0.5, '#e88a22', '#7a3c14', 11); });
  m.part('paper', () => { m.ext({ pts: [[-1.35, 0.35], ...smooth([[-1.35, 0.35], [-0.7, -0.05], [0.1, -0.2], [0.5, -0.15]], 10), [0.26, -1.15], [-0.26, -1.15]], from: 0.28, to: 0.33, bevel: 0.015, mat: paper }); m.ext({ pts: [...smooth([[-0.45, -0.3], [0.4, -0.1], [1.35, 0.42]], 10), [0.26, -1.15], [-0.26, -1.15]], from: 0.35, to: 0.4, bevel: 0.015, mat: paint('#ddcba4', 0.1) }); });
  m.part('bow', () => { const pink = paint('#c8285a', 0.4); m.box({ x: [-0.32, 0.32], y: [-1.12, -0.92], z: [0.3, 0.46], bevel: 0.04, mat: pink }); for (const s of [-1, 1]) { petal(m, [0, -1.02, 0.47], s > 0 ? 18 : 162, 0.62, 0.2, pink, { cup: 0.4 }); m.ext({ pts: [[0, -1.02], [s * 0.18, -1.02], [s * 0.42, -1.65], [s * 0.22, -1.62], [s * 0.14, -1.72]], from: 0.42, to: 0.46, mat: pink }); } m.ball({ at: [0, -1.02, 0.5], r: 0.12, mat: pink }); });
  return m;
}
