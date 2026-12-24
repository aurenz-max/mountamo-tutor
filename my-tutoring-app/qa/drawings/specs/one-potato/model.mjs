/** One potato. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 2, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), a = linear('#c0904e'), b = linear('#8f5f2c'), rnd = dice(19), r3 = (x, q) => 1.0 * Math.max(0.001, 1 - (Math.abs(x) / 1.55) ** 2.3) ** 0.5 * (1 + 0.05 * Math.sin(2 * q + 1) + 0.045 * Math.sin(3 * q + x * 2.4) + 0.05 * Math.sin(x * 3));
  m.move(at(0, 0, 0, 14), () => { const on = (x, q, k = 1) => [x, r3(x, q) * k * Math.cos(q), r3(x, q) * k * 0.92 * Math.sin(q)];
    m.part('potato', () => mesh(m, Array.from({ length: 61 }, (_, i) => Array.from({ length: 64 }, (_, j) => on(-1.549 + (i / 60) * 3.098, (j / 64) * 2 * Math.PI))), { mat: { color: '#a9773c', gloss: 0.12, skin: ([x, y, z]) => mix(a, b, 0.4 + 0.3 * Math.sin(x * 5 + y * 3) * Math.sin(z * 4 + 1) + 0.13 * Math.sin(x * 29 + z * 25) * Math.sin(y * 27)) } }));
    m.part('eyes', () => { for (const [x, q, l] of [[-0.95, 0.9, 0.1], [-0.45, 1.75, 0.13], [0.15, 0.75, 0.12], [0.55, 1.6, 0.14], [1.05, 1.0, 0.09], [-0.15, 1.2, 0.08], [-0.9, 1.65, 0.08], [0.95, 1.95, 0.08]]) { m.hose({ pts: Array.from({ length: 7 }, (_, i) => { const u = -1 + i / 3; return on(x + u * l, q + 0.05 * (1 - u * u), 1.003); }), r: 0.02, mat: paint('#5a3816', 0.05), noShadow: true }); } });
  });
  return m;
}
