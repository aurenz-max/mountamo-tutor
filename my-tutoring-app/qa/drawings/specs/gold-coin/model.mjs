/** One gold coin. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, starOf } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 2.2 }), ground = false;

export function build() {
  const m = new Laid(), gold = paint('#d49a14', 0.8), deep = paint('#a86f06', 0.5), R = 1.4;
  m.part('coin', () => { m.ext({ pts: Array.from({ length: 200 }, (_, i) => { const a = (i / 200) * 2 * Math.PI, r = R * (i % 2 ? 1 : 0.988); return [r * Math.cos(a), r * Math.sin(a)]; }), from: -0.16, to: 0.12, bevel: 0.05, mat: gold, crease: 60 }); m.ext({ pts: circle(R - 0.06, 90), holes: [circle(R - 0.22, 84).reverse()], from: 0.12, to: 0.17, bevel: 0.02, mat: paint('#e6b434', 0.8), crease: 60 }); m.flat(circle(R - 0.22, 84), 0.121, deep); });
  m.part('star', () => m.ext({ pts: starOf(0, 0, 0.85, { inner: 0.45 }), from: 0.12, to: 0.2, bevel: 0.05, mat: paint('#ecbd3c', 0.8) }));
  return m;
}
