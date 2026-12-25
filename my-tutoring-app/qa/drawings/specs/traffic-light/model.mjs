/** A traffic light on its pole. */
import { circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(1.5, { up: 0.7, side: 1.4 });

/** When it works, one light is lit at a time: green, then yellow for a short time, then red. `off` says when each one is dark. */
const off = { red: [0, 0.6], yellow: [0.6, 0.45], green: [0.45, 1] }, unlit = { red: '#4a1218', yellow: '#4a3a12', green: '#0f3d22' };

export function build(works = false) {
  const m = new Laid(), box = paint('#39445a', 0.4), dk = paint('#1c2434', 0.3), D = 0.4;
  m.part('pole', () => { m.box({ x: [-0.5, 0.5], y: [0, 0.14], z: [-0.4, 0.4], bevel: 0.04, mat: M.steel }); m.rod([0, 0.1, -0.05], [0, 0.9, -0.05], 0.13, M.steel, { n: 24 }); });
  m.part('box', () => m.box({ x: [-0.72, 0.72], y: [0.8, 3.5], z: [-D, D], r: 0.2, bevel: 0.07, mat: box }));
  [['red', '#e8242a', 2.95], ['yellow', '#f6bc1c', 2.15], ['green', '#22b850', 1.35]].forEach(([n, c, y]) => { m.part(n, () => { m.ext({ pts: circle(0.36, 44, 0, y), from: D, to: D + 0.04, bevel: 0.015, mat: dk, crease: 60 }); m.ext({ pts: circle(0.3, 44, 0, y), from: D + 0.04, to: D + 0.1, bevel: 0.05, mat: { color: c, glow: 0.7, gloss: 0.6 }, crease: 60 }); if (works) m.ext({ pts: circle(0.305, 44, 0, y), from: D + 0.04, to: D + 0.105, bevel: 0.05, mat: { color: unlit[n], glow: 0.05, gloss: 0.6 }, crease: 60, when: off[n] }); }); m.part('hoods', () => m.ext({ pts: [...arc(0, y, 0.42, 5, 175, 24), ...arc(0, y, 0.36, 175, 5, 24)], from: D, to: D + 0.34, bevel: 0.015, mat: box, crease: 50 })); });
  return m;
}
export const motion = { seconds: 10, frames: 20, build: (t) => { const m = build(true); m.time = t; return m; } };
