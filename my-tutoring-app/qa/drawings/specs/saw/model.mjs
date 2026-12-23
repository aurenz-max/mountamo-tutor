/** A hand saw. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 1.8, 9], to: [0.05, 0.02, 0], fov: 25, size: 1000 }, ground = false;
const steel = paint('#a3aebb', 0.75), wood = { color: '#a8622a', gloss: 0.5, skin: ([x, y]) => mix(linear('#bd7634'), linear('#8f4e1e'), 0.5 + 0.4 * Math.sin(x * 9 + y * 22)) }, brass = paint('#d0a030', 0.8);

export function build() {
  const m = new Model();
  m.move(at(0, 0, 0, 10), () => {
    // The blade narrows towards its tip, and every tooth is cut into its lower edge.
    m.part('blade', () => { const N = 46, teeth = []; for (let i = 0; i < N; i++) { const x = 0.95 - (i / N) * 2.95, w = 2.95 / N; teeth.push([x, -0.42], [x - w * 0.5, -0.505]); } m.ext({ pts: [[0.95, 0.42], ...[[0.95, -0.42]], ...teeth.slice(1), [-2.0, -0.42], [-2.03, -0.1], [-1.95, -0.06]].reverse(), from: -0.02, to: 0.02, bevel: 0.006, mat: steel, tag: 'blade' }); m.paint({ p: [[-1.7, -0.02, 0.02], [0.75, 0.32, 0.02]], n: [0, 0, 1], mat: paint('#c9d2dc', 0.6), width: 0.018, opacity: 0.8 }); });
    const loop = smooth([[0.78, 0.5], [1.1, 0.56], [1.5, 0.66], [1.86, 0.56], [1.84, 0.4], [1.66, 0.26], [1.68, -0.16], [1.88, -0.42], [1.82, -0.6], [1.56, -0.62], [1.26, -0.52], [0.98, -0.5], [0.74, -0.4], [0.86, -0.12], [0.7, 0.2]], 80, true), hole = smooth([[1.16, 0.3], [1.36, 0.36], [1.46, 0.2], [1.46, -0.16], [1.38, -0.34], [1.18, -0.3], [1.1, 0]], 40, true);
    m.part('handle', () => m.ext({ pts: loop.slice().reverse(), holes: [hole.slice().reverse()], from: -0.1, to: 0.1, bevel: 0.04, mat: wood, over: 'blade', tag: 'handle' }));
    m.part('bolts', () => { for (const [x, y] of [[0.94, 0.32], [0.98, -0.32], [0.98, 0.02]]) m.move(at(x, y, 0.1).multiply(turnX(90)), () => m.lathe({ line: [[0.06, 0], [0.06, 0.02], [0.03, 0.035]], n: 22, mat: brass, over: ['handle', 'blade'] })); });
  });
  return m;
}
