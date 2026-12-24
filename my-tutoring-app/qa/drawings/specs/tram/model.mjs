/** A tram car. Metres; it faces left. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-9, 4.8, 15], to: [0, 1.9, 0], fov: 25, size: 1050 };

export function build() {
  const m = new Laid(), W = 1.15, green = paint('#1f7a5a', 0.6), cream = paint('#e9dfc6', 0.4), dk = paint('#2a3240', 0.35), g = paint('#5fb4dc', 0.85), L = 3.6;
  m.part('rails', () => { for (const z of [-0.75, 0.75]) m.box({ x: [-4.4, 4.4], y: [0, 0.08], z: [z - 0.05, z + 0.05], mat: M.steel }); });
  m.part('wheels', () => { for (const x of [-2.3, -1.3, 1.3, 2.3]) { m.ext({ pts: circle(0.36, 40, x, 0.42), from: -0.85, to: -0.72, mat: M.dark }); m.ext({ pts: circle(0.36, 40, x, 0.42), from: 0.72, to: 0.87, bevel: 0.03, mat: M.dark }); m.ext({ pts: circle(0.13, 24, x, 0.42), from: 0.87, to: 0.92, bevel: 0.02, mat: M.steel }); } });
  m.part('frame', () => { m.box({ x: [-3.2, 3.2], y: [0.5, 0.72], z: [-0.95, 0.95], bevel: 0.03, mat: dk }); });
  m.part('body', () => { m.box({ x: [-L, L], y: [0.7, 1.75], z: [-W, W], r: 0.05, bevel: 0.05, mat: green }); m.lines([[[-L + 0.1, 1.5], [L - 0.1, 1.5]], [[-L + 0.1, 0.95], [L - 0.1, 0.95]]], W, 0.05, paint('#e8b43a', 0.4)); m.box({ x: [-L, L], y: [1.75, 3.0], z: [-W, W], r: 0.04, bevel: 0.04, mat: cream });
    const X = [-2.35, -1.45, -0.55, 0.55 - 0.2, 1.25, 2.15]; X.forEach(x => m.marks([round(rect(x, 1.95, x + 0.72, 2.75), 0.08)], W, g)); for (const z of [-0.62, 0.62]) m.paint({ p: [[-L, 1.95, z - 0.42], [-L, 1.95, z + 0.42], [-L, 2.75, z + 0.42], [-L, 2.75, z - 0.42]], n: [-1, 0, 0], mat: g });
    for (const x of [-3.42, 2.98]) { m.box({ x: [x, x + 0.52], y: [0.85, 2.85], z: [W, W + 0.03], bevel: 0.01, mat: green }); m.marks([rect(x + 0.08, 1.6, x + 0.44, 2.7)], W + 0.03, g); } });
  m.part('lamp', () => { m.rod([-L, 1.3, 0], [-L - 0.1, 1.3, 0], 0.2, M.chrome, { n: 32, bevel: 0.03 }); m.rod([-L - 0.1, 1.3, 0], [-L - 0.13, 1.3, 0], 0.15, M.lamp, { n: 30 }); m.box({ x: [-L - 0.18, -L], y: [0.62, 0.82], z: [-0.95, 0.95], bevel: 0.03, mat: dk }); });
  m.part('roof', () => { m.ext({ pts: [...arc(0, 3.0, 1.28, 0, 180, 20, 0.34)], axis: 'x', from: -L - 0.15, to: L + 0.15, bevel: 0.05, mat: dk, crease: 50 }); m.rod([0.6, 3.3, 0], [2.6, 4.3, 0], 0.035, M.steel, { n: 8 }); m.box({ x: [2.45, 2.75], y: [4.26, 4.36], z: [-0.4, 0.4], bevel: 0.02, mat: M.steel }); });
  return m;
}
