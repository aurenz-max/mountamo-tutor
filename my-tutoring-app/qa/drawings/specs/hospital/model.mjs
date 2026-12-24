/** A hospital. */
import { circle, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { building } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5, 4, 14], to: [0, 1.7, 0], fov: 23, size: 1000 };

export function build() {
  const m = new Laid(), wall = paint('#d9dee6', 0.15), blue = paint('#2f7fb5', 0.8), red = paint('#d0242c', 0.4), F = 0.9;
  m.part('ground', () => m.box({ x: [-2.8, 2.8], y: [0, 0.08], z: [-1, 1.7], bevel: 0.02, mat: paint('#8b929c', 0.1) }));
  m.part('wings', () => { for (const s of [-1, 1]) { building(m, { x: s < 0 ? [-2.6, -0.9] : [0.9, 2.6], y: [0.08, 2.1], z: [-0.8, 0.6], mat: wall, rows: 3, cols: 3 }); m.box({ x: s < 0 ? [-2.68, -0.85] : [0.85, 2.68], y: [2.1, 2.2], z: [-0.88, 0.68], bevel: 0.02, mat: blue }); } });
  m.part('middle', () => { m.box({ x: [-0.95, 0.95], y: [0.08, 3.1], z: [-0.8, F], bevel: 0.03, mat: wall }); m.box({ x: [-1.03, 1.03], y: [3.1, 3.22], z: [-0.88, F + 0.08], bevel: 0.02, mat: blue }); });
  m.part('cross', () => { m.ext({ pts: circle(0.58, 48, 0, 2.38), from: F, to: F + 0.05, bevel: 0.02, mat: paint('#f0f3f6', 0.3), crease: 60 }); m.ext({ pts: [[-0.13, -0.4], [0.13, -0.4], [0.13, -0.13], [0.4, -0.13], [0.4, 0.13], [0.13, 0.13], [0.13, 0.4], [-0.13, 0.4], [-0.13, 0.13], [-0.4, 0.13], [-0.4, -0.13], [-0.13, -0.13]].map(([x, y]) => [x, y + 2.38]), from: F + 0.05, to: F + 0.1, bevel: 0.015, mat: red }); });
  m.part('door', () => { m.marks([rect(-0.62, 1.32, -0.12, 1.62), rect(0.12, 1.32, 0.62, 1.62)], F, blue); m.marks([rect(-0.5, 0.08, -0.02, 0.98), rect(0.02, 0.08, 0.5, 0.98)], F, blue); m.box({ x: [-0.85, 0.85], y: [1.02, 1.16], z: [F, F + 0.6], bevel: 0.03, mat: red }); for (const x of [-0.75, 0.75]) m.rod([x, 0.08, F + 0.5], [x, 1.02, F + 0.5], 0.04, wall, { n: 14 }); });
  return m;
}
