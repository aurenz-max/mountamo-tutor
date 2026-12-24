/** A corner of a beach. Metres. */
import { at, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { canopy } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4.5, 7, 13], to: [0, 1, 0], fov: 26, size: 1000 };

export function build() {
  const m = new Laid(), sand = paint('#d9b36a', 0.05), foam = paint('#e9f2f7', 0.3), edge = (z0, amp = 0.16) => Array.from({ length: 41 }, (_, i) => [-3 + i * 0.15, -(z0 + amp * Math.sin(i * 0.42) + 0.08 * Math.sin(i * 0.9))]);
  m.part('sand', () => m.ext({ pts: round(rect(-3, -2.6, 3, 2.6), 0.4), axis: 'y', from: -0.35, to: 0, bevel: 0.08, mat: sand }));
  m.part('sea', () => { const water = (z0, h, mat) => m.ext({ pts: [...edge(z0), ...round([[3, 2.6], [-3, 2.6]], 0)], axis: 'y', from: 0, to: h, bevel: 0.02, mat, crease: 80 }); water(-0.35, 0.03, foam); water(-0.62, 0.07, { color: '#2a9ac4', gloss: 0.85 }); water(-1.5, 0.1, { color: '#1a70b0', gloss: 0.85 }); for (const [z, x0, x1] of [[-1.15, -2.3, -0.6], [-1.1, 0.7, 2.2], [-2.05, -1.6, 0.4], [-2.1, 1.2, 2.5]]) m.hose({ pts: Array.from({ length: 13 }, (_, i) => [x0 + ((x1 - x0) * i) / 12, 0.13, z + 0.07 * Math.sin(i * 1.05)]), r: 0.035, mat: foam, noShadow: true }); });
  m.part('towel', () => { const T = (x0, x1, mat) => m.box({ x: [x0, x1], y: [0.01, 0.05], z: [0.7, 1.55], mat }); m.move(turnY(-8), () => { for (let i = 0; i < 8; i++) T(0.15 + i * 0.27, 0.15 + (i + 1) * 0.27, paint(i % 2 ? '#e6e8ea' : '#7a3fb0', 0.08)); }); });
  m.part('umbrella', () => m.move(at(-0.75, 0, 0.55, 12), () => { m.rod([0, -0.05, 0], [0, 2.6, 0], 0.05, paint('#cfd6de', 0.6), { n: 14 }); canopy(m, 1.75, 0.85, [paint('#d2232e', 0.2), paint('#e8e6de', 0.2)], { y: 1.85, n: 10 }); m.ball({ at: [0, 2.74, 0], r: 0.08, mat: paint('#e8e6de', 0.3) }); }));
  m.part('ball', () => m.ball({ at: [1.9, 0.3, 1.95], r: 0.3, mat: paint('#e8a417', 0.5) }));
  return m;
}
