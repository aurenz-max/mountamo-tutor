/** A mango lying on its side, blushing from yellow to red. Decimetres divided by... about 1 unit is 4 cm. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { blade } from '../../kit/everyday.mjs';
import { linear, mix, oval, smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 2.6, 8.4], to: [0, 1.15, 0], fov: 24, size: 850 };
const yellow = linear('#f0ab1c'), red = linear('#c62a1c'), green = linear('#7aa02c');

export function build() {
  const m = new Laid();
  m.part('fruit', () => m.move(at(0, 1.08, 0, 24), () => oval(m, [0, 0, 0], [1.5, 1.08, 0.98], { color: '#f0ab1c', gloss: 0.6, skin: ([x, y]) => { const q = x * 0.75 + (y - 1.08) * 0.9; return mix(mix(yellow, red, Math.max(0, Math.min(1, 0.15 + q * 0.75))), green, Math.max(0, Math.min(0.75, (-q - 0.75) * 0.9))); } }, { n: 72, rows: 40, shape: ([x, y, z]) => { const u = x / 1.5; return [x + 0.02, y * (1 + 0.13 * u) - 0.2 * u * u * (u < 0 ? 1.3 : 0.4) + 0.1 * u, z * (1 + 0.08 * u)]; } })));
  m.part('stem', () => tube(m, smooth([[1.16, 1.98, 0], [1.26, 2.16, 0], [1.3, 2.36, 0]], 8), 0.06, paint('#6b4a24', 0.15), { n: 12 }));
  m.part('leaf', () => blade(m, [1.24, 2.12, 0.02], 168, { out: t => 1.5 * t, rise: t => 0.5 * Math.sin(t * 2.3), wide: t => 0.3 * Math.sin(Math.PI * Math.min(0.99, t + 0.02)) ** 0.8, mat: paint('#2f8a3a', 0.4) }));
  return m;
}
