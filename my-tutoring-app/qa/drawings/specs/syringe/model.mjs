/** A syringe. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), clear = { color: '#a9c8da', gloss: 0.85 }, white = paint('#e4e8ee', 0.5);
  m.move(at(0, 0, 0, 135), () => {
    m.part('needle', () => { m.rod([0, 1.35, 0], [0, 2.45, 0], 0.028, M.chrome, { n: 10 }); m.lathe({ line: [[0.16, 1.12], [0.12, 1.3], [0.07, 1.42]], n: 28, mat: paint('#1f78c8', 0.5) }); });
    m.part('plunger', () => { m.rod([0, -1.2, 0], [0, -2.2, 0], 0.11, white, { n: 16 }); m.ext({ pts: circle(0.36, 40), axis: 'y', from: -2.3, to: -2.2, bevel: 0.03, mat: white }); });
    m.part('barrel', () => { m.lathe({ line: [[0.38, -1.2], [0.38, 0.95], [0.3, 1.1], [0.12, 1.16]], n: 48, mat: clear }); m.lathe({ line: [[0.387, -0.35], [0.387, 0.92], [0.31, 1.08]], n: 48, mat: { color: '#e0567a', gloss: 0.8, glow: 0.05 } }); m.lathe({ line: [[0.388, -0.5], [0.388, -0.35]], n: 48, mat: paint('#262d3a', 0.4) }); m.box({ x: [-0.72, 0.72], y: [-1.3, -1.18], z: [-0.24, 0.24], r: 0.05, bevel: 0.03, mat: white }); });
    m.part('marks', () => { for (let i = 0; i < 8; i++) { const a0 = 1.9, l = i % 2 ? 0.35 : 0.6; m.hose({ pts: Array.from({ length: 6 }, (_, k) => { const a = a0 - (k / 5) * l; return [0.392 * Math.cos(a), -0.9 + i * 0.24, 0.392 * Math.sin(a)]; }), r: 0.016, mat: paint('#f2f6fa', 0.2), noShadow: true }); } });
  });
  return m;
}
