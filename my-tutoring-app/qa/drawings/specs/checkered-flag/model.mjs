/** A checkered flag on a stick. */
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), C = [paint('#262d3a', 0.15), paint('#e6e9ee', 0.12)], P = (u, v) => [-1.35 + 3.1 * u - 0.06 * Math.sin(8 * u), 1.75 - 1.9 * v - 0.22 * u + 0.1 * Math.sin(6.5 * u + 0.4), 0.3 * u ** 0.8 * Math.sin(7.6 * u + 0.8 * v)];
  m.part('pole', () => { m.rod([-1.42, -2.0, 0], [-1.42, 1.95, 0], 0.065, paint('#b07a3c', 0.45), { n: 18 }); m.ball({ at: [-1.42, 2.0, 0], r: 0.12, mat: paint('#d8a030', 0.7) }); });
  m.part('cloth', () => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) mesh(m, Array.from({ length: 9 }, (_, a) => Array.from({ length: 4 }, (_, b) => P((i + a / 8) / 6, (j + b / 3) / 4))), { mat: C[(i + j) % 2], ring: false }); });
  return m;
}
