/** A steel spoon. Centimetres over two. */
import { Model, turnY } from '../../kit/solids.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 7.4, 6.6], to: [0, 0.2, 0], fov: 41, size: 1000 };
const steel = { color: '#c3cad4', metal: 1, gloss: 0.7 };

export function build() {
  const m = new Model();
  // Along the spoon: place, half width, height of the edge, depth of the bowl.
  const line = smooth([[-3.6, 0.02, 0.42, 0.0], [-3.5, 0.32, 0.42, 0.06], [-3.1, 0.68, 0.41, 0.26], [-2.4, 0.86, 0.4, 0.38], [-1.6, 0.74, 0.42, 0.3], [-1.0, 0.4, 0.46, 0.1], [-0.6, 0.2, 0.54, 0.01], [0, 0.15, 0.62, 0], [1.4, 0.17, 0.66, 0], [2.7, 0.26, 0.52, 0], [3.3, 0.3, 0.4, 0], [3.55, 0.2, 0.34, 0], [3.62, 0.02, 0.33, 0]], 90);
  const top = (k) => line.map(([x, w, y, d]) => Array.from({ length: 41 }, (_, j) => { const v = (j / 40) * 2 - 1; return [x, y - d * (1 - v * v) + (d ? 0 : 0.035 * (1 - v * v)) + k, w * 1.03 * v]; }));
  m.move(turnY(38), () => {
    const rim = line.map(([x, w, y, d]) => Array.from({ length: 28 }, (_, j) => { const a = (j / 28) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [x, y + (s < 0 ? s * (d + 0.07) : s * 0.03), w * c]; }));
    m.part('spoon', () => { mesh(m, rim, { mat: steel, tag: 'back' }); mesh(m, top(0.036), { mat: steel, ring: false, on: 'back' }); });
  });
  return m;
}
