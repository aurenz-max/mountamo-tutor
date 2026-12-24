/** A straight stretch of road going away from the child. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-0.9, 5.2, 9.5], to: [0, 0.2, -0.6], fov: 26, size: 950 }, ground = false;

export function build() {
  const m = new Laid(), Z0 = -4.6, Z1 = 2.3, flat = (x0, x1, z0, z1, y, mat) => m.paint({ p: [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]], n: [0, 1, 0], mat });
  m.part('grass', () => m.box({ x: [-2.5, 2.5], y: [-0.35, 0], z: [Z0, Z1], bevel: 0.03, mat: paint('#3f9434', 0.06) }));
  m.part('road', () => { m.box({ x: [-1.5, 1.5], y: [0, 0.07], z: [Z0, Z1], mat: paint('#4e5765', 0.1) }); for (const s of [-1, 1]) flat(s * 1.34 - 0.05, s * 1.34 + 0.05, Z0, Z1, 0.07, paint('#f0f2f5', 0.1)); for (let i = 0; i < 5; i++) flat(-0.08, 0.08, Z1 - 0.95 - i * 1.4, Z1 - 0.1 - i * 1.4, 0.07, paint('#f6c42a', 0.1)); });
  m.part('trees', () => { const tree = (x, z, h) => m.move(at(x, 0, z), () => { m.rod([0, 0, 0], [0, h * 0.4, 0], 0.07, paint('#6b4526', 0.1), { n: 12 }); oval(m, [0, h * 0.75, 0], [h * 0.36, h * 0.42, h * 0.36], paint('#2f8a34', 0.08), { n: 24, rows: 14 }); }); for (const [x, z, h] of [[-2.0, -3.9, 1.2], [2.05, -3.4, 1.1], [-2.05, -1.9, 1.15], [2.05, -0.9, 1.2]]) tree(x, z, h); });
  return m;
}
