/** Half an avocado, cut face to the child: dark skin, green rim, pale middle and the seed. Centimetres divided by three. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth } from '../../kit/shapes.mjs';
import { facing, Laid } from '../../kit/laid.mjs';

export const view = { ...facing(0, { up: 1.8, side: 2.2, far: 9 }), size: 850 }, ground = false;
const half = smooth([[0, -1.55], [0.62, -1.45], [1.12, -1.0], [1.24, -0.4], [1.0, 0.25], [0.72, 0.85], [0.5, 1.4], [0.2, 1.68], [0, 1.72]], 40), line = (k) => { const l = half.map(([x, y]) => [x, y]), full = [...l, ...l.slice(1, -1).reverse().map(([x, y]) => [-x, y])]; return full.map(([x, y]) => [x * k, -0.12 + (y + 0.12) * k]); };
const skin = paint('#23371c', 0.35), rim = linear('#8cb83a'), pale = linear('#e8e08c'), edge = linear('#5f9a2a');

export function build() {
  const m = new Laid();
  m.move(at(0, 0, 0, -14), () => {
    m.part('skin', () => mesh(m, [[0.001, -0.95], [0.4, -0.88], [0.72, -0.64], [0.93, -0.3], [1, 0]].map(([k, z]) => line(k).map(([x, y]) => [x, y, z])), { mat: skin }));
    m.part('flesh', () => mesh(m, [1, 0.965, 0.9, 0.8, 0.6, 0.3, 0.001].map((k, i) => line(k).map(([x, y]) => [x, y, i ? 0.03 : 0])), { mat: { color: '#cfd46a', gloss: 0.45, skin: undefined }, both: true, ...{ mat: { color: '#d9d877', gloss: 0.45 } } }));
    m.part('flesh', () => { [[0.965, edge], [0.93, rim], [0.84, mix(rim, pale, 0.5)], [0.74, pale]].forEach(([k, c], i) => m.flat(line(k), 0.035 + i * 0.004, paint(['#5f9a2a', '#8cb83a', '#bccf62', '#e3dc86'][i], 0.45))); });
    m.part('seed', () => { m.flat(Array.from({ length: 40 }, (_, i) => [0.69 * Math.cos(i / 40 * 6.283), -0.5 + 0.69 * Math.sin(i / 40 * 6.283)]), 0.055, paint('#a89a4c', 0.2)); oval(m, [0, -0.5, 0.1], [0.62, 0.64, 0.5], { color: '#7a3f1c', gloss: 0.75 }, { n: 48, rows: 26 }); });
  });
  return m;
}
