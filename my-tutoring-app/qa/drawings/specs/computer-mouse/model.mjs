/** A computer mouse. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, cushion } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.4, 8, 5.4], to: [0, 0.4, 0], fov: 22, size: 900 };

export function build() {
  const m = new Laid(), body = paint('#d7dce3', 0.55), hy = (x, z) => 0.95 * Math.sqrt(Math.max(0, 1 - (x / 0.98) ** 2.6 * 0.6)) * (1 - 0.35 * ((z + 1.5) / 3 - 0.35) ** 2 * 4 * (z > -0.4 ? 0.75 : 1.4));
  m.part('cable', () => tube(m, smooth([[0, 0.3, -1.4], [0.05, 0.25, -2.1], [0.7, 0.1, -2.7], [1.6, 0.08, -2.6], [2.1, 0.08, -3.2]], 30), 0.075, paint('#2a3240', 0.4), { n: 12 }));
  m.part('body', () => cushion(m, { x: [-0.95, 0.95], y: [0.02, 1.05], z: [-1.5, 1.5], sq: 2.7, edge: 2.6, mat: body, n: 64, rows: 26 }));
  const on = (x, z) => { const k = (Math.abs(x) / 0.95) ** 2.7 + (Math.abs(z) / 1.5) ** 2.7, s = (1 - Math.min(1, k) ** (2.6 / 2.7)) ** (1 / 2.6); return [x, 0.535 + 0.515 * s + 0.006, z]; }, ink = paint('#707b8c', 0.2);
  m.part('buttons', () => { m.hose({ pts: Array.from({ length: 11 }, (_, i) => on(0, -1.46 + i * 0.125)), r: 0.02, mat: ink, noShadow: true }); m.hose({ pts: Array.from({ length: 21 }, (_, i) => on(-0.93 + i * 0.093, -0.2)), r: 0.02, mat: ink, noShadow: true }); });
  m.part('wheel', () => { m.ext({ pts: round(rect(-0.14, -0.34, 0.14, 0.34), 0.12).map(([x, y]) => [x, y + 0.75]), axis: 'y', from: 0.98, to: 1.02, mat: paint('#2a3240', 0.3) }); m.rod([-0.08, 0.92, -0.75], [0.08, 0.92, -0.75], 0.2, paint('#1f74c8', 0.4), { n: 30, bevel: 0.02 }); });
  return m;
}
