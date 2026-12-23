/** A blue bowl, empty. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { linear, mix, smooth, tube, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.2, 7.8], to: [0, 0.42, 0], fov: 23, size: 900 };
const blue = { color: '#1663b8', gloss: 0.75 }, white = { color: '#d5dbe3', gloss: 0.6 }, deep = { ...white, skin: ([x, y]) => mix(linear('#7f90a8'), linear('#d5dbe3'), (y - 0.2) * 1.1 + 0.25 + x * 0.22) };

export function build() {
  const m = new Model(), out = smooth([[0.001, 0], [0.5, 0], [0.54, 0.06], [0.62, 0.12], [1.0, 0.38], [1.24, 0.72], [1.32, 1.02]], 36), inn = smooth([[1.27, 1.02], [1.2, 0.76], [1.0, 0.44], [0.6, 0.23], [0.001, 0.16]], 30);
  vessel(m, { out, inn, mat: blue, inside: deep, n: 72, tag: 'inside', part: 'bowl' });
  m.solids.at(-1).tag = 'bowl';
  m.part('rim', () => tube(m, circle(1.295, 72).map(([x, z]) => [x, 1.02, z]), 0.032, white, { n: 10, loop: true, up: [0, 1, 0], over: 'inside', tag: 'rim' }));
  for (const s of m.solids) if (s.tag === 'bowl') s.over = 'inside';
  return m;
}
