/** A picnic table with its two benches. Metres times 1.3. */
import { paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4.2, 4, 9], to: [0, 0.7, 0], fov: 23, size: 1000 };

export function build() {
  const m = new Laid(), wood = [paint('#b9793a', 0.15), paint('#aa6c30', 0.15)], X = 2.0, plank = (z0, z1, y, i) => m.box({ x: [-X, X], y: [y, y + 0.08], z: [z0, z1], bevel: 0.015, mat: wood[i % 2] });
  const leg = (x, s) => m.ext({ pts: [[-s * 0.3, 1.38], [-s * 0.12, 1.38], [-s * 0.88, 0], [-s * 1.08, 0]], axis: 'x', from: x - 0.06, to: x + 0.06, bevel: 0.015, mat: wood[1] });
  m.part('bench', () => { plank(-1.45, -1.27, 0.72, 0); plank(-1.24, -1.06, 0.72, 1); });
  m.part('legs', () => { for (const x of [-1.45, 1.45]) { leg(x, -1); m.box({ x: [x - 0.12, x - 0.06], y: [0.58, 0.72], z: [-1.4, 1.4], mat: wood[1] }); m.box({ x: [x - 0.06, x + 0.06], y: [1.24, 1.38], z: [-0.7, 0.7], mat: wood[1] }); } });
  m.part('legs', () => { for (const x of [-1.45, 1.45]) leg(x, 1); });
  m.part('table', () => { for (let i = 0; i < 6; i++) plank(-0.78 + i * 0.26, -0.78 + i * 0.26 + 0.235, 1.38, i); });
  m.part('bench', () => { plank(1.06, 1.24, 0.72, 1); plank(1.27, 1.45, 0.72, 0); });
  return m;
}
