/** A dog's bone. Decimetres times two. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { oval, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.8, 7.6], to: [0, 0.3, 0], fov: 23, size: 950 };
const white = { color: '#d6cbb4', gloss: 0.3 };

export function build() {
  const m = new Model();
  m.move(at(0, 0.36, 0).multiply(turnY(18)), () => {
    m.part('ends', () => { for (const s of [-1, 1]) for (const z of [-1, 1]) m.move(at(s * 1.32, 0, z * 0.27).multiply(turnY(s * z * 24)), () => oval(m, [0, 0, 0], [0.42, 0.34, 0.33], white, { n: 44, rows: 24, tag: z < 0 ? 'back' : 'front', over: z < 0 ? [] : ['back', 'shaft'] })); });
    m.part('shaft', () => tube(m, Array.from({ length: 41 }, (_, i) => [-1.2 + (2.4 * i) / 40, 0, 0]), (u) => 0.21 + 0.13 * Math.abs(2 * u - 1) ** 3.2, white, { n: 40, over: 'back', tag: 'shaft' }));
  });
  return m;
}
export { views } from './views.mjs';
