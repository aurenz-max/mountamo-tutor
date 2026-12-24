/** A post office with a mailbox by its door. */
import { at, rect } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-4.6, 4, 13], to: [0, 1.4, 0], fov: 23, size: 1000 };

export function build() {
  const m = new Laid(), brick = paint('#a8552f', 0.08), cream = paint('#e6dcc4', 0.2), blue = paint('#1f58a8', 0.45), glass = paint('#3f8fc4', 0.9), F = 0.9;
  m.part('ground', () => m.box({ x: [-2.5, 2.5], y: [0, 0.08], z: [-1, 1.7], bevel: 0.02, mat: paint('#8b929c', 0.1) }));
  m.part('walls', () => { m.box({ x: [-2.1, 2.1], y: [0.08, 2.2], z: [-0.9, F], mat: brick }); const l = []; for (let y = 0.24; y < 2.1; y += 0.16) l.push([[-2.1, y], [2.1, y]]); m.lines(l, F, 0.012, paint('#d2b9a4')); });
  m.part('windows', () => { for (const x of [-1.4, 1.4]) { m.box({ x: [x - 0.46, x + 0.46], y: [0.62, 1.5], z: [F, F + 0.05], bevel: 0.015, mat: cream }); m.marks([rect(x - 0.38, 0.7, x - 0.02, 1.42), rect(x + 0.02, 0.7, x + 0.38, 1.42)], F + 0.05, glass); } });
  m.part('door', () => { m.box({ x: [-0.5, 0.5], y: [0.08, 1.55], z: [F, F + 0.05], bevel: 0.015, mat: cream }); m.marks([rect(-0.41, 0.08, -0.015, 1.46), rect(0.015, 0.08, 0.41, 1.46)], F + 0.05, blue); m.marks([rect(-0.34, 0.75, -0.08, 1.36), rect(0.08, 0.75, 0.34, 1.36)], F + 0.05, glass); });
  m.part('roof', () => { m.box({ x: [-2.25, 2.25], y: [2.2, 2.34], z: [-1, F + 0.14], bevel: 0.02, mat: cream }); m.box({ x: [-1.05, 1.05], y: [1.72, 2.95], z: [F + 0.14, F + 0.24], r: 0.08, bevel: 0.03, mat: blue }); m.box({ x: [-0.68, 0.68], y: [1.92, 2.75], z: [F + 0.24, F + 0.29], bevel: 0.015, mat: paint('#f0ead8', 0.2) }); m.lines([[[-0.62, 2.69], [0, 2.26], [0.62, 2.69]], [[-0.62, 1.98], [-0.18, 2.36]], [[0.62, 1.98], [0.18, 2.36]]], F + 0.29, 0.045, blue); });
  m.part('mailbox', () => m.move(at(1.75, 0.08, 1.3), () => { for (const x of [-0.18, 0.18]) m.box({ x: [x - 0.04, x + 0.04], y: [0, 0.2], z: [-0.16, 0.16], mat: M.dark }); m.ext({ pts: [[-0.27, 0.16], [0.27, 0.16], [0.27, 0.68], ...arc(0, 0.68, 0.27, 0, 180, 16).slice(1, -1), [-0.27, 0.68]], from: -0.24, to: 0.24, bevel: 0.03, mat: blue, crease: 50 }); m.marks([rect(-0.18, 0.64, 0.18, 0.72)], 0.24, M.black); m.marks([rect(-0.16, 0.34, 0.16, 0.54)], 0.24, paint('#f0ead8', 0.2)); }));
  return m;
}
