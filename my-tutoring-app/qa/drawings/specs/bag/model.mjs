/** A red bag with two tan handles and a zipped pocket. Decimetres. */
import { Model, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion, mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 2.6, 7.4], to: [0, 1.15, 0], fov: 26, size: 1000 };
const red = paint('#a8162a', 0.42), dark = paint('#7a0d1c', 0.4), brass = { color: '#dcae52', metal: 0.85, gloss: 0.75 }, tan = paint('#9a6231', 0.4);

export function build() {
  const m = new Model();
  m.part('bag', () => cushion(m, { x: [-1.3, 1.3], y: [0, 1.75], z: [-0.5, 0.5], sq: 5, edge: 6, n: 72, rows: 34, mat: red, tag: 'bag', shape: ([x, y, z]) => [x * (1.04 - 0.07 * y), y, z * (1.08 - 0.28 * y)] }));
  m.part('handle', () => { for (const z of [-0.24, 0.3]) tube(m, smooth([[-0.62, 1.35, z + 0.08 * Math.sign(z)], [-0.6, 1.75, z], [-0.5, 2.2, z * 0.8], [-0.22, 2.48, z * 0.7], [0.22, 2.48, z * 0.7], [0.5, 2.2, z * 0.8], [0.6, 1.75, z], [0.62, 1.35, z + 0.08 * Math.sign(z)]], 48), 0.07, tan, { ...(z > 0 ? { over: 'bag', tag: 'near' } : { tag: 'far' }) }); m.solids.find(s => s.tag === 'bag').over = 'far'; });
  m.part('rings', () => { for (const x of [-0.62, 0.62]) m.ball({ at: [x, 1.32, 0.44], r: 0.1, mat: brass, over: ['near', 'bag'] }); });
  m.part('pocket', () => cushion(m, { x: [-0.82, 0.82], y: [0.2, 1.0], z: [0.38, 0.68], sq: 7, edge: 5, n: 56, rows: 22, mat: dark, over: ['bag', 'near'], tag: 'pocket' }));
  m.part('zip', () => { tube(m, smooth([[-0.7, 0.86, 0.66], [0, 0.88, 0.7], [0.7, 0.86, 0.66]], 16), 0.03, brass, { over: 'pocket', tag: 'zip' }); m.box({ x: [0.42, 0.52], y: [0.6, 0.86], z: [0.7, 0.735], r: 0.03, bevel: 0.008, mat: brass, over: ['zip', 'pocket'] }); });
  return m;
}
