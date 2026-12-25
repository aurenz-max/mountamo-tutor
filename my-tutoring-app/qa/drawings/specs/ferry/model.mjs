/** A passenger ferry. Metres divided by five; it faces left. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, mesh } from '../../kit/shapes.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-6, 4, 16], to: [0, 1.4, 0], fov: 24, size: 1050 };

/** It sails along, rocking a little. `t`: the ripples run back past it. */
export function build(t) {
  const w = 2 * Math.PI * (t ?? 0);
  const m = new Laid(), W = 0.95, white = paint('#e2e7ee', 0.45), blue = paint('#1c56a8', 0.55), glass = paint('#2a78b8', 0.9), red = paint('#c8262c', 0.5), sea = paint('#1c78b8', 0.8);
  m.part('water', () => m.ext({ pts: ellipse(0, 0, 4.2, 1.7, 80), axis: 'y', from: 0, to: 0.08, bevel: 0.03, mat: sea, crease: 60 }));
  if (t !== undefined) ripples(m, t);
  m.move(at(0, 0.025 * Math.sin(w), 0, 0.7 * Math.sin(w + 1) - 0.7 * Math.sin(1)), () => {
  // The hull narrows to a point at the bow.
  const plan = (k, tip) => [[3.1, -W * k], [3.1, W * k], [-1.7, W * k], [-2.7, W * k * 0.6], [tip, 0], [-2.7, -W * k * 0.6], [-1.7, -W * k]], at0 = (y, k, tip) => smooth(plan(k, tip), 70, true).map(([x, z]) => [x, y, z]);
  m.part('hull', () => { mesh(m, [at0(0.06, 0.86, -3.0), at0(0.5, 0.95, -3.25), at0(0.72, 1, -3.38)], { mat: blue, both: true }); mesh(m, [at0(0.72, 1, -3.38), at0(1.15, 1.04, -3.6)], { mat: white, both: true }); m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: at0(1.15, 1.04, -3.6) }], mat: paint('#b9c4d2', 0.2) }); m.marks(Array.from({ length: 9 }, (_, i) => circle(0.085, 20, -1.3 + i * 0.5, 0.92)), W * 1.035, glass); });
  const deck = (x0, x1, y0, y1, w, n) => { m.box({ x: [x0, x1], y: [y0, y1], z: [-w, w], r: 0.05, bevel: 0.03, mat: white }); const l = (x1 - x0 - 0.3) / n; m.marks(Array.from({ length: n }, (_, i) => round(rect(x0 + 0.15 + i * l + l * 0.14, y0 + 0.17, x0 + 0.15 + (i + 1) * l - l * 0.14, y1 - 0.13), 0.04)), w, glass); m.box({ x: [x0 - 0.1, x1 + 0.1], y: [y1, y1 + 0.07], z: [-w - 0.06, w + 0.06], bevel: 0.015, mat: blue }); };
  m.part('decks', () => { deck(-2.1, 2.8, 1.15, 1.78, 0.84, 10); deck(-1.6, 2.2, 1.85, 2.42, 0.74, 8); });
  m.part('bridge', () => { m.box({ x: [-1.3, -0.3], y: [2.49, 3.0], z: [-0.6, 0.6], r: 0.05, bevel: 0.03, mat: white }); m.marks([rect(-1.2, 2.66, -0.82, 2.9), rect(-0.76, 2.66, -0.4, 2.9)], 0.6, glass); m.paint({ p: [[-1.3, 2.66, -0.5], [-1.3, 2.66, 0.5], [-1.3, 2.9, 0.5], [-1.3, 2.9, -0.5]], n: [-1, 0, 0], mat: glass }); m.rod([-0.8, 3.0, 0], [-0.8, 3.6, 0], 0.03, M.chrome, { n: 10 }); });
  m.part('funnel', () => m.move(at(1.05, 2.49, 0), () => { m.lathe({ line: [[0.36, 0], [0.32, 0.72]], n: 40, mat: red }); m.lathe({ line: [[0.33, 0.72], [0.31, 0.95], [0.001, 0.95]], n: 40, mat: paint('#2b3446', 0.4) }); }));
  });
  return m;
}
/** Pale lines on the water in front of the ship. Each runs back to the next one's place, and all are short at the ends. */
function ripples(m, t) {
  const foam = { color: '#a9d3ec', gloss: 0.1, glow: 0.2 }, loop = 4;
  m.part('water', () => { for (const [z, x0, x1] of [[1.12, -3.0, 3.0], [1.4, -2.0, 2.0]]) for (let n = Math.round((x1 - x0) / 0.75), i = 0; i < n; i++) { const u = (i + ((t * loop) % 1)) / n, x = x0 + (x1 - x0) * u, l = 0.12 + 0.24 * Math.sin(Math.PI * u); m.ext({ pts: ellipse(x, -z, l / 2, 0.025, 14), axis: 'y', from: 0.08, to: 0.085, mat: foam, loop, noShadow: true }); } });
}
export const motion = { seconds: 6, frames: 32, build };
