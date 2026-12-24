/** A T-bone steak. */
import { round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 2.6, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), o = smooth([[-1.5, 0.75], [-0.6, 1.25], [0.5, 1.2], [1.5, 0.8], [1.75, 0.0], [1.1, -0.65], [0.35, -0.9], [-0.35, -1.3], [-1.05, -1.0], [-1.45, -0.2]], 80, true), k = (q, dx = 0, dy = 0) => o.map(([x, y]) => [x * q + dx, y * q + dy]), fat = paint('#ead9c6', 0.35);
  m.part('fat', () => m.ext({ pts: k(1), from: -0.32, to: 0.1, bevel: 0.1, mat: fat, crease: 60 }));
  m.part('meat', () => { m.ext({ pts: k(0.87), from: 0.1, to: 0.16, bevel: 0.04, mat: paint('#b32a2e', 0.45), crease: 60 }); const v = paint('#e3a9a0', 0.3); m.lines([smooth([[-1.05, 0.55], [-0.75, 0.75], [-0.35, 0.7]], 10), smooth([[0.45, 0.75], [0.85, 0.6], [1.1, 0.25]], 10), smooth([[-0.95, -0.15], [-0.75, -0.5], [-0.4, -0.65]], 10), smooth([[0.75, -0.2], [1.05, -0.1], [1.3, 0.05]], 8), smooth([[-1.05, 0.2], [-0.85, 0.28], [-0.7, 0.22]], 8), smooth([[0.35, -0.45], [0.6, -0.4]], 5)], 0.16, 0.055, v); });
  m.part('bone', () => { const b = round([[-0.75, 0.42], [0.55, 0.55], [0.55, 0.28], [0.12, 0.2], [0.05, -0.9], [-0.2, -0.95], [-0.2, 0.15], [-0.75, 0.12]], 0.1); m.ext({ pts: b, from: 0.12, to: 0.24, bevel: 0.05, mat: paint('#eee6d6', 0.4) }); });
  return m;
}
