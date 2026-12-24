/** One envelope, its flap closed with a heart. */
import { at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, heartOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 1.1 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.7, H = 1.12, white = paint('#dfe2e8', 0.12);
  m.move(at(0, 0, 0, -5), () => {
    m.part('envelope', () => m.ext({ pts: round(rect(-W, -H, W, H), 0.06), from: -0.07, to: 0.02, bevel: 0.02, mat: white }));
    m.part('folds', () => { m.ext({ pts: [[-W + 0.02, -H + 0.02], [W - 0.02, -H + 0.02], [0.14, 0.12], [-0.14, 0.12]], from: 0.02, to: 0.045, bevel: 0.008, mat: paint('#ccd2dc', 0.12) }); m.ext({ pts: round([[-W + 0.01, H - 0.01], [0, -0.28], [W - 0.01, H - 0.01]], [0.02, 0.14, 0.02]), from: 0.045, to: 0.08, bevel: 0.015, mat: paint('#eceef2', 0.12) }); });
    m.part('seal', () => m.ext({ pts: heartOf(0, -0.08, 0.32), from: 0.08, to: 0.16, bevel: 0.05, mat: paint('#c81f2e', 0.5), crease: 50 }));
  });
  return m;
}
