/** A cloud that blows. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { puffs } from '../../kit/everyday.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.5 }), ground = false;

export function build() {
  const m = new Laid(), white = paint('#dfe6ef', 0.05), air = paint('#7cc4e6', 0.4), ink = paint('#22304a', 0.4);
  m.part('cloud', () => puffs(m, white, [[-1.75, 0.75, -0.2, 0.5], [-2.3, 0.1, -0.1, 0.52], [-1.05, 0.8, -0.2, 0.52], [-1.95, -0.5, 0, 0.55], [-1.15, -0.5, 0, 0.5], [-0.75, 0.15, 0, 0.55], [-1.45, 0.1, 0.3, 0.85]]));
  m.part('face', () => { const z = 1.2; for (const x of [-1.62, -1.02]) m.hose({ pts: arc(x, 0.32, 0.13, 200, 340, 8).map(p => [...p, z]), r: 0.035, mat: ink, noShadow: true }); for (const x of [-1.75, -0.86]) m.flat(ellipse(x, 0.02, 0.17, 0.12, 24), z, paint('#eaa0a8', 0.1)); m.flat(circle(0.16, 26, -0.98, -0.26), z, paint('#c9707c', 0.2)); m.flat(circle(0.085, 22, -0.96, -0.26), z + 0.02, ink); });
  const gust = (y, x0, x1, r, up, w) => { const s = up ? 1 : -1, pts = [...Array.from({ length: 12 }, (_, i) => [x0 + ((x1 - x0) * i) / 11, y * (0.55 + 0.45 * (i / 11)), 0]), ...Array.from({ length: 24 }, (_, i) => { const q = (i + 1) / 24, a = -Math.PI / 2 + q * 1.5 * Math.PI, k = r * (1 - 0.35 * q); return [x1 + k * Math.cos(a), y + s * (r + k * Math.sin(a)), 0]; })]; tube(m, smooth(pts, 80), (t) => w * (1 - 0.8 * t), air, { n: 14, flat: 0.3 }); };
  m.part('wind', () => { gust(0.3, 0.05, 1.7, 0.42, true, 0.12); gust(-0.75, 0.0, 1.4, 0.36, false, 0.12); tube(m, Array.from({ length: 20 }, (_, i) => [0.1 + i * 0.125, -0.25 + 0.05 * Math.sin(i * 0.5), 0]), (t) => 0.11 * (1 - 0.85 * t), air, { n: 14, flat: 0.3 }); });
  return m;
}
