/** A mailbox by the road, its door open and its flag down. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-5, 3.6, 9], to: [0, 1.9, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), blue = paint('#2a68b0', 0.6), o = (k = 1) => [[-0.62 * k, 2.0 + (1 - k) * 0.2], [0.62 * k, 2.0 + (1 - k) * 0.2], [0.62 * k, 2.65], ...arc(0, 2.65, 0.62 * k, 0, 180, 20)].map(([z, y]) => [z, y]);
  m.part('post', () => { m.box({ x: [-0.18, 0.18], y: [0, 1.9], z: [-0.18, 0.18], bevel: 0.03, mat: paint('#9a6634', 0.15) }); m.box({ x: [-0.95, 0.95], y: [1.86, 2.0], z: [-0.42, 0.42], bevel: 0.03, mat: paint('#9a6634', 0.15) }); });
  m.part('box', () => { m.ext({ pts: o(), axis: 'x', from: -1.25, to: 1.25, bevel: 0.04, mat: blue, crease: 40 }); const cap = (k, x, mat) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([-1, 0, 0]), p: o(k).map(([z, y]) => m.point([x, y, z])) }], mat, noShadow: true }); cap(0.92, -1.256, paint('#0b1a30', 0.05)); });
  m.part('door', () => m.move(at(-1.27, 2.0, 0, 78), () => m.ext({ pts: o(0.97).map(([z, y]) => [z, y - 2.0]), axis: 'x', from: -0.03, to: 0.03, bevel: 0.015, mat: paint('#3a80cc', 0.6), crease: 40 })));
  m.part('flag', () => { m.box({ x: [-0.05, 0.75], y: [2.42, 2.52], z: [0.63, 0.68], bevel: 0.01, mat: paint('#c82530', 0.4) }); m.box({ x: [0.7, 1.05], y: [2.38, 2.72], z: [0.63, 0.68], bevel: 0.01, mat: paint('#c82530', 0.4) }); m.ext({ pts: circle(0.07, 18, 0, 2.47), from: 0.68, to: 0.72, mat: M.chrome }); });
  return m;
}
