/** An office block. */
import { rect } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { building } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5, 4.6, 13], to: [0, 2.1, 0], fov: 25, size: 950 };

export function build() {
  const m = new Laid(), wall = paint('#7f93ad', 0.2), trim = paint('#d5dce6', 0.25), glass = paint('#2f86c4', 0.9);
  m.part('ground', () => m.box({ x: [-1.6, 1.6], y: [0, 0.08], z: [-1.1, 1.5], bevel: 0.02, mat: paint('#8b929c', 0.1) }));
  m.part('building', () => { building(m, { x: [-1.2, 1.2], y: [0.75, 4.2], z: [-0.8, 0.8], mat: wall, glass, rows: 7, cols: 4, side: 3, top: 0.14, lit: (i) => i % 9 === 4 }); m.box({ x: [-1.28, 1.28], y: [0.08, 0.82], z: [-0.88, 0.88], bevel: 0.03, mat: trim }); m.box({ x: [-1.28, 1.28], y: [4.2, 4.34], z: [-0.88, 0.88], bevel: 0.03, mat: trim }); m.box({ x: [0.1, 0.8], y: [4.34, 4.65], z: [-0.4, 0.3], bevel: 0.03, mat: wall }); m.rod([-0.6, 4.34, -0.1], [-0.6, 5.0, -0.1], 0.025, M.chrome, { n: 10 }); });
  m.part('door', () => { m.marks([rect(-0.36, 0.08, -0.015, 0.66), rect(0.015, 0.08, 0.36, 0.66), rect(-1.1, 0.24, -0.5, 0.66), rect(0.5, 0.24, 1.1, 0.66)], 0.88, glass); m.box({ x: [-0.55, 0.55], y: [0.7, 0.79], z: [0.88, 1.25], bevel: 0.02, mat: paint('#c23a2a', 0.4) }); });
  return m;
}
