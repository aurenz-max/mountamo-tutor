/** A white flag on a wooden stick, waved in the air. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.6, { up: 0.8, side: 1.2 }), ground = false;

export function build(t = 0) {
  const m = new Laid(), w = 2 * Math.PI * t, wood = paint('#a5682f', 0.3);
  m.move(at(-0.6, 0, 0, -10 + 5 * Math.sin(w)), () => {
    m.part('stick', () => { m.rod([0, -0.2, 0], [0, 3.42, 0], 0.075, wood, { n: 24 }); m.ball({ at: [0, 3.42, 0], r: 0.1, mat: wood }); });
    m.part('cloth', () => mesh(m, Array.from({ length: 41 }, (_, i) => { const u = i / 40; return Array.from({ length: 15 }, (_, j) => { const v = j / 14, g = u ** 0.8; return [0.02 + 2.35 * u, 3.3 - 1.65 * v - 0.12 * u * u + 0.09 * g * Math.sin(6.5 * u - w + 0.4), 0.09 + 0.3 * g * Math.sin(8.2 * u - w + 0.9 * v)]; }); }), { mat: { color: '#dfe5ed', gloss: 0.12 }, ring: false }));
    m.part('ties', () => { for (const y of [3.2, 2.48, 1.76]) m.hose({ pts: circle(0.09, 14).map(([x, z]) => [x, y, z]).concat([[0.09, y, 0]]), r: 0.022, mat: paint('#c9cfd8', 0.2) }); });
  });
  return m;
}
export const motion = { seconds: 2.4, frames: 20, build, slip: 4 };
