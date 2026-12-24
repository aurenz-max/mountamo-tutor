/** A worker's bright vest. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), org = paint('#e0661a', 0.15), yel = { color: '#e6e23a', glow: 0.15, gloss: 0.3 }, half = (s) => [[s * 0.03, -1.8], [s * 1.25, -1.8], [s * 1.22, 0.1], ...smooth([[s * 1.22, 0.1], [s * 0.98, 0.7], [s * 0.98, 1.65]], 8), [s * 0.4, 1.8], [s * 0.03, 0.55]];
  m.part('back', () => m.ext({ pts: [[-1.2, -1.75], [1.2, -1.75], [1.18, 0.1], [0.95, 0.7], [0.95, 1.65], [0.42, 1.8], [0, 1.6], [-0.42, 1.8], [-0.95, 1.65], [-0.95, 0.7], [-1.18, 0.1]], from: -0.3, to: -0.22, mat: paint('#9a4410', 0.1) }));
  for (const s of [-1, 1]) m.part('vest', () => { m.ext({ pts: half(s), from: -0.12, to: 0.14, bevel: 0.05, mat: org, crease: 40 }); const z = 0.14, q = (l) => l.map(([x, y]) => [s * x, y]); m.marks([q([[0.55, -0.9], [0.8, -0.9], [0.86, 1.6], [0.6, 1.66]]), q(rect(0.08, -0.65, 1.18, -0.3)), q(rect(0.08, -1.5, 1.18, -1.15))], z, yel); m.marks([q([[0.63, -0.3], [0.72, -0.3], [0.77, 1.55], [0.69, 1.58]]), q(rect(0.08, -0.53, 1.18, -0.42)), q(rect(0.08, -1.38, 1.18, -1.27))], z, paint('#dfe5ec', 0.6)); });
  m.part('zip', () => m.box({ x: [-0.04, 0.04], y: [-1.78, 0.5], z: [0.1, 0.17], mat: paint('#2c3443', 0.4) }));
  return m;
}
