/** A striped woven rug with a fringe. Decimetres times five. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.6, 4.8, 7.4], to: [0, 0, 0.05], fov: 25, size: 900 };
const BANDS = ['#a8121f', '#d9c9a0', '#1558a8', '#d9c9a0', '#d08a0c', '#a8121f', '#1f7a4a', '#d9c9a0', '#1558a8', '#d9c9a0', '#a8121f'].map(c => paint(c, 0.04));

export function build() {
  const m = new Model(), W = 1.65, D = 0.95, n = BANDS.length, lift = (x, z) => 0.06 + 0.035 * Math.max(0, Math.sin(x * 2.2 + 0.6)) * Math.max(0, z / D) + 0.32 * Math.max(0, (x - 1.15) / 0.5) ** 2 * Math.max(0, z / D + 0.3) * 0.6;
  // One corner curls up a little. Each stripe is its own strip of cloth, so its edge stays sharp.
  m.part('rug', () => BANDS.forEach((mat, i) => { const x0 = -W + (i / n) * 2 * W, x1 = x0 + (2 * W) / n; mesh(m, Array.from({ length: 5 }, (_, a) => Array.from({ length: 21 }, (_, b) => { const x = x0 + (a / 4) * (x1 - x0), z = -D + (b / 20) * 2 * D; return [x, lift(x, z), z]; })), { mat, ring: false, tag: 'rug' });
    for (let q = 1; q < 4; q++) { const x = x0 + (q / 4) * (x1 - x0); m.hose({ pts: Array.from({ length: 13 }, (_, b) => { const z = -D + (b / 12) * 2 * D; return [x, lift(x, z) + 0.004, z]; }), r: 0.006, mat: paint('#2a1c10', 0.02), over: 'rug', noShadow: true }); } }));
  m.part('edge', () => { for (const s of [-1, 1]) tube(m, Array.from({ length: 25 }, (_, i) => { const x = -W + (i / 24) * 2 * W; return [x, lift(x, s * D) - 0.01, s * D]; }), 0.03, paint('#7a0c16', 0.05), { n: 8, up: [0, 1, 0], over: s > 0 ? 'rug' : undefined, tag: s > 0 ? 'hem' : 'far' }); });
  m.part('fringe', () => { for (const s of [-1, 1]) for (let i = 0; i < 27; i++) { const z = -D + 0.03 + (i / 26) * (2 * D - 0.06), x = s * W, y = lift(x, z), b = 0.03 * Math.sin(i * 3.7); m.hose({ pts: smooth([[x, y, z], [x + s * 0.12, y + 0.005, z + b * 0.5], [x + s * 0.27, Math.max(0.025, y - 0.03), z + b]], 6), r: 0.017, mat: paint('#d9c9a0', 0.05), over: s > 0 ? ['rug', 'hem'] : undefined }); } });
  return m;
}
