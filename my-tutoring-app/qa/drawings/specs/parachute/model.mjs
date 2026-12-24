/** A parachute with a crate. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { canopy } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: -0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), cord = paint('#d5dbe3', 0.2), R = 2.1, n = 12, C = ['#d8302e', '#eceef0', '#1f6fc4', '#eceef0'];
  const rim = (i) => { const a = (i / n) * 2 * Math.PI; return [R * Math.cos(a), 0.75, R * Math.sin(a)]; }, tie = (i) => { const p = rim(i); return [p[0] * 0.12, -1.85, p[2] * 0.12]; };
  m.part('cords', () => { for (let i = 0; i < n; i++) if (rim(i)[2] < 0.1) m.hose({ pts: [rim(i), tie(i)], r: 0.013, mat: cord, noShadow: true }); });
  m.part('canopy', () => canopy(m, R, 1.05, C.map(c => paint(c, 0.25)), { y: 0.65, n, under: paint('#7d3a40', 0.05) }));
  m.part('cords', () => { for (let i = 0; i < n; i++) if (rim(i)[2] >= 0.1) m.hose({ pts: [rim(i), tie(i)], r: 0.015, mat: cord, noShadow: true }); });
  m.part('box', () => { m.box({ x: [-0.3, 0.3], y: [-2.4, -1.85], z: [-0.3, 0.3], bevel: 0.03, mat: paint('#b9813f', 0.15) }); m.marks([rect(-0.06, -2.4, 0.06, -1.85)], 0.3, paint('#e0c08a', 0.2)); m.lines([[[-0.28, -2.12], [0.28, -2.12]]], 0.3, 0.025, paint('#6d4418')); });
  return m;
}
