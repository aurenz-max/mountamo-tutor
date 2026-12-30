/** A kimono spread out: wide sleeves, a front that crosses, a sash and flowers. Decimetres divided by two. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(-0.1, { up: 1.2, side: 1, far: 10.5 }), ground = false;
const cloth = paint('#1d4d9e', 0.12), lining = paint('#0d2550', 0.05), white = paint('#e8e6ea', 0.1), sash = paint('#b81a2c', 0.2), cord = paint('#e6b23a', 0.3), fold = paint('#12326b'), petal = paint('#f0a8c4', 0.1), mid = paint('#f5d25a', 0.1);

export function build() {
  const m = new Laid();
  const seam = (list, z, w, mat) => { for (const l of list) m.hose({ pts: l.map(([x, y]) => [x, y, z]), r: w / 2, mat, noShadow: true }); };
  const flower = (x, y, r, z) => { for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * 2 * Math.PI) / 5; m.flat(Array.from({ length: 14 }, (_, k) => { const b = (k / 14) * 2 * Math.PI, u = 0.55 * r + 0.42 * r * Math.cos(b), v = 0.3 * r * Math.sin(b); return [x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a)]; }), z, petal); } m.flat(Array.from({ length: 12 }, (_, k) => [x + 0.17 * r * Math.cos(k / 12 * 6.283), y + 0.17 * r * Math.sin(k / 12 * 6.283)]), z + 0.005, mid); };
  const sheet = (x0, x1, y0, y1, bulge, mat, z = 0, slope = 0) => mesh(m, Array.from({ length: 19 }, (_, i) => Array.from({ length: 25 }, (_, j) => { const u = j / 24, v = i / 18, x = x0 + (x1 - x0) * u; return [x, y1 + (y0 - y1) * v - slope * Math.abs(x), z + bulge * Math.sin(Math.PI * u) + 0.02 * Math.sin(x * 12 + v * 2)]; })), { mat, ring: false });
  m.part('lining', () => m.ext({ pts: [[-0.5, 1.72], [0.5, 1.72], [0.42, 0.9], [-0.42, 0.9]], from: -0.12, to: -0.08, mat: lining }));
  m.part('sleeves', () => { for (const s of [-1, 1]) { sheet(s * 0.74, s * 2.05, 0.0, 1.66, 0.1, cloth, -0.02, 0.05); seam([[[s * 2.02, 1.55], [s * 2.02, -0.06]]], 0.02, 0.06, white); seam([[[s * 1.3, 0.9], [s * 1.27, 0.0]], [[s * 1.65, 0.7], [s * 1.66, 0.02]]], 0.1, 0.02, fold); flower(s * 1.42, 0.42, 0.26, 0.12); flower(s * 1.78, 0.95, 0.17, 0.1); flower(s * 1.02, 1.12, 0.15, 0.1); } });
  // The left side lies over the right one, so the edges cross like a letter y.
  const half = (s, z) => mesh(m, Array.from({ length: 25 }, (_, i) => { const y = 1.66 - (i / 24) * 3.6, edge = y > 0.35 ? s * 0.36 - s * 0.66 * ((1.66 - y) / 1.31) : -s * 0.3 - s * 0.12 * ((0.35 - y) / 2.3); return Array.from({ length: 21 }, (_, j) => { const u = j / 20, out = s * (0.84 - 0.1 * Math.exp(-((y - 0.05) ** 2) / 0.12) + 0.04 * Math.max(0, -y)), x = edge + (out - edge) * u; return [x, y - 0.05 * Math.abs(x), z + 0.12 * Math.sqrt(Math.max(0, 1 - (x / 1.02) ** 2)) + 0.015 * Math.sin(x * 14 + y)]; }); }), { mat: cloth, ring: false });
  const collar = (s, z) => { const p = [[s * 0.43, 1.72], [s * 0.3, 1.5], [-s * 0.33, 0.32]], w = 0.09; m.ext({ pts: [[p[0][0] - w * s, 1.72], [p[0][0] + w * s, 1.72], [p[1][0] + w * s * 1.3, 1.46], [p[2][0] + w * s * 1.3, 0.32], [p[2][0] - w * s * 1.1, 0.32], [p[1][0] - w * s, 1.5]], from: z, to: z + 0.05, bevel: 0.015, mat: white }); };
  m.part('body', () => { half(-1, 0.06); }); m.part('collar', () => collar(-1, 0.17));
  m.part('body', () => { half(1, 0.12); seam([[[-0.36, -0.3], [-0.41, -1.9]], [[0.3, -0.35], [0.34, -1.95]]], 0.25, 0.022, fold); for (const [x, y, r] of [[0.5, -0.75, 0.24], [0.02, -1.15, 0.28], [0.52, -1.52, 0.3], [-0.12, -1.7, 0.18], [0.56, 0.98, 0.17]]) flower(x, y, r, 0.25); });
  m.part('collar', () => collar(1, 0.24));
  m.part('sash', () => { mesh(m, [0.4, 0.37, 0, -0.28, -0.31].map((y, i) => Array.from({ length: 25 }, (_, j) => { const x = (j / 24 - 0.5) * 1.62; return [x, y, (i % 4 ? 0.3 : 0.26) + 0.1 * Math.sqrt(1 - (x / 0.83) ** 2)]; })), { mat: sash, ring: false }); seam([[[-0.8, 0.045], [0.8, 0.045]]], 0.41, 0.075, cord); m.flat([[0, 0.18], [0.15, 0.045], [0, -0.09], [-0.15, 0.045]], 0.45, white); });
  return m;
}
