/** A screen on a stand, with a keyboard. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion } from '../../kit/shapes.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 3, 9.5], to: [0, 1.4, 0.3], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), steel = paint('#c3cad4', 0.6), black = paint('#1d2431', 0.6);
  m.part('stand', () => { m.box({ x: [-0.65, 0.65], y: [0, 0.07], z: [-0.45, 0.4], r: 0.02, bevel: 0.02, mat: steel }); m.ext({ pts: [[-0.32, 0.07], [0.32, 0.07], [0.24, 1.0], [-0.24, 1.0]], from: -0.25, to: -0.15, bevel: 0.02, mat: steel }); });
  m.part('screen', () => { m.box({ x: [-1.85, 1.85], y: [0.75, 3.0], z: [-0.16, 0], r: 0.1, bevel: 0.04, mat: black }); m.flat(round(rect(-1.72, 1.0, 1.72, 2.88), 0.04), 0.004, { color: '#1c68b8', glow: 0.35, gloss: 0.3 }); m.marks([[[-1.72, 1.0], [-1.72, 1.5], ...arc(-0.6, 1.0, 1.0, 140, 40, 12, 0.85), ...arc(1.0, 0.9, 1.0, 130, 45, 10, 0.9), [1.72, 1.0]]], 0.004, { color: '#2f9a68', glow: 0.3, gloss: 0 }); m.marks([circle(0.24, 30, 1.0, 2.4)], 0.004, { color: '#ffd55a', glow: 0.8, gloss: 0 }); for (let i = 0; i < 3; i++) m.marks([round(rect(-1.55, 2.5 - i * 0.36, -1.3, 2.75 - i * 0.36), 0.05)], 0.004, { color: ['#f0a030', '#e8e8f0', '#e05a7a'][i], glow: 0.4, gloss: 0 }); m.marks([circle(0.04, 16, 0, 0.87)], 0, paint('#aeb8c6')); });
  m.part('keyboard', () => { m.box({ x: [-1.5, 1.05], y: [0, 0.1], z: [0.95, 1.85], bevel: 0.03, mat: steel }); for (let r = 0; r < 4; r++) for (let c = 0; c < 12; c++) { if (r === 3 && c > 3 && c < 9) { if (c === 4) m.box({ x: [-1.42 + 4 * 0.2, -1.42 + 9 * 0.2 - 0.04], y: [0.1, 0.14], z: [1.03 + r * 0.2, 1.19 + r * 0.2], bevel: 0.01, mat: paint('#eef1f5', 0.3), noShadow: true }); continue; } m.box({ x: [-1.42 + c * 0.2, -1.26 + c * 0.2], y: [0.1, 0.14], z: [1.03 + r * 0.2, 1.19 + r * 0.2], bevel: 0.01, mat: paint('#eef1f5', 0.3), noShadow: true }); } });
  m.part('mouse', () => cushion(m, { x: [1.3, 1.62], y: [0, 0.2], z: [1.1, 1.65], sq: 2.6, edge: 2.4, mat: paint('#e6eaef', 0.5), n: 28, rows: 12 }));
  return m;
}
