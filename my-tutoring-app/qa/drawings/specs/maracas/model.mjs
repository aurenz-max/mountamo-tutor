/** Two maracas, crossed. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), one = (x, deg, a, b, z) => m.move(at(x, -1.6, z, deg), () => {
    m.part('handle', () => m.lathe({ line: smooth([[0.001, -0.08], [0.15, -0.02], [0.13, 0.25], [0.1, 0.9], [0.12, 1.5]], 20), n: 28, mat: paint('#b8783a', 0.45) }));
    const r = (y) => 0.74 * Math.sqrt(Math.max(0, 1 - ((y - 2.35) / 0.95) ** 2));
    m.part('shaker', () => { m.lathe({ line: Array.from({ length: 33 }, (_, i) => { const y = 1.41 + (i / 32) * 1.88; return [Math.max(0.001, r(y)), y]; }), n: 56, mat: paint(a, 0.65) }); m.lathe({ line: Array.from({ length: 7 }, (_, i) => { const y = 2.14 + i * 0.07; return [r(y) * 1.012, y]; }), n: 56, mat: paint(b, 0.5) }); for (let i = 0; i < 12; i++) { const q = rad(-10 + i * 18), y = 2.35; m.ball({ at: [r(y) * 1.01 * Math.cos(q), y, r(y) * 1.01 * Math.sin(q)], r: 0.07, mat: paint('#eceef0', 0.4), noShadow: true }); } });
  });
  one(0.3, -25, '#e0a41a', '#1f6fc4', -0.2); one(-0.3, 25, '#c92832', '#e8b62a', 0.2);
  return m;
}
