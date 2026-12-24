/** A small railway station and its platform. */
import { circle, rect, sub, cross, unit } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4.8, 4.4, 13], to: [0, 1.4, 0.2], fov: 25, size: 1000 };

export function build() {
  const m = new Laid(), wall = paint('#d8b06a', 0.12), red = paint('#a83a2a', 0.2), dk = paint('#2f3b50', 0.3), glass = paint('#3f8fc4', 0.9), white = paint('#eceff3', 0.3), F = 0.1;
  m.part('platform', () => m.box({ x: [-2.8, 2.8], y: [0, 0.42], z: [-1.4, 1.05], bevel: 0.03, mat: paint('#98a0ab', 0.1) }));
  m.part('platform', () => m.paint({ p: rect(-2.78, 0.8, 2.78, 0.92).map(([x, z]) => [x, 0.42, z]).reverse(), n: [0, 1, 0], mat: paint('#e8b82a', 0.3) }));
  m.part('building', () => { m.box({ x: [-2.1, 2.1], y: [0.42, 1.75], z: [-1.2, F], mat: wall }); for (const x of [-1.55, -0.85, 0.85, 1.55]) m.marks([rect(x - 0.22, 0.78, x + 0.22, 1.4)], F, glass); m.marks([rect(-0.34, 0.42, -0.015, 1.36), rect(0.015, 0.42, 0.34, 1.36)], F, dk); });
  m.part('roof', () => { const e = 1.75, t = 2.5; m.keep({ faces: [[[-2.35, e, F + 0.25], [2.35, e, F + 0.25], [1.85, t, -0.55], [-1.85, t, -0.55]], [[-2.35, e, -1.35], [-2.35, e, F + 0.25], [-1.85, t, -0.55]]].map(p => ({ kind: 'cap', holes: [], p, n: unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))) })), mat: red }); for (let i = 1; i < 6; i++) { const u = i / 6, z = F + 0.25 - u * 0.9, y = e + (t - e) * u, x = 2.35 - 0.5 * u; m.paint({ p: [[-x, y, z], [x, y, z]], n: unit([0, 0.8, 0.75]), mat: paint('#6d2016'), width: 0.02 }); } });
  m.part('tower', () => { m.box({ x: [-0.5, 0.5], y: [1.72, 2.95], z: [-0.5, F + 0.3], bevel: 0.03, mat: wall }); m.ext({ pts: [[-0.62, 2.95], [0.62, 2.95], [0, 3.55]], from: -0.6, to: F + 0.4, bevel: 0.02, mat: red }); m.ext({ pts: circle(0.36, 44, 0, 2.4), from: F + 0.3, to: F + 0.36, bevel: 0.02, mat: dk, crease: 60 }); m.ext({ pts: circle(0.3, 44, 0, 2.4), from: F + 0.36, to: F + 0.365, mat: white, crease: 60 }); m.lines([[[0, 2.4], [0, 2.62]], [[0, 2.4], [0.15, 2.4]]], F + 0.365, 0.035, dk); });
  m.part('shelter', () => { for (const x of [-2.4, 2.4]) { m.rod([x, 0.42, 0.6], [x, 1.55, 0.6], 0.045, dk, { n: 14 }); } m.box({ x: [-2.65, 2.65], y: [1.55, 1.64], z: [0.1, 0.8], bevel: 0.02, mat: dk }); });
  m.part('tracks', () => { for (let i = 0; i < 14; i++) m.box({ x: [-2.72 + i * 0.41, -2.56 + i * 0.41], y: [0, 0.05], z: [1.2, 2.0], mat: paint('#6b4a2f', 0.05) }); for (const z of [1.38, 1.82]) m.box({ x: [-2.85, 2.85], y: [0.05, 0.13], z: [z - 0.03, z + 0.03], mat: M.chrome }); });
  return m;
}
