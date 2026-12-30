/** A tall case clock with a brass pendulum. It swings. Decimetres divided by five. */
import { at, circle, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { wallClock } from '../../kit/everyday.mjs';
import { arc, facing, Laid } from '../../kit/laid.mjs';
import { turned } from '../../kit/shapes.mjs';

export const view = facing(2.15, { up: 1.4, side: 2.8, far: 14 });
const wood = { color: '#7a3f1c', gloss: 0.55 }, dark = { color: '#4d2510', gloss: 0.45 }, brass = { color: '#e3ad3c', metal: 0.75, gloss: 0.8 }, back = paint('#1a100a', 0.1), small = at(0, 0).clone().makeScale(0.42, 0.42, 0.42);

export function build(t) {
  const m = new Laid(), s = t === undefined ? 9 : 11 * Math.sin(2 * Math.PI * t);
  m.part('case', () => {
    m.box({ x: [-0.86, 0.86], y: [0, 0.16], z: [-0.46, 0.46], bevel: 0.04, mat: dark }); m.box({ x: [-0.78, 0.78], y: [0.16, 0.98], z: [-0.4, 0.4], bevel: 0.03, mat: wood }); m.lines([rect(-0.56, 0.32, 0.56, 0.82).concat([[-0.56, 0.32]])], 0.4, 0.035, dark);
    m.box({ x: [-0.84, 0.84], y: [0.98, 1.08], z: [-0.45, 0.45], bevel: 0.04, mat: dark }); m.box({ x: [-0.62, 0.62], y: [1.08, 2.9], z: [-0.34, 0.3], bevel: 0.02, mat: wood }); m.marks([rect(-0.44, 1.2, 0.44, 2.8)], 0.3, back);
  });
  m.part('pendulum', () => m.move(at(0, 2.86, 0.33, s), () => { m.box({ x: [-0.03, 0.03], y: [-1.32, 0], z: [0, 0.02], mat: brass }); m.ext({ pts: circle(0.24, 44, 0, -1.3), from: 0.02, to: 0.08, bevel: 0.03, mat: brass, crease: 60 }); }));
  m.part('door', () => { m.ext({ pts: rect(-0.58, 1.1, 0.58, 2.88), holes: [rect(-0.44, 1.22, 0.44, 2.76).reverse()], from: 0.42, to: 0.47, bevel: 0.015, mat: wood }); m.ball({ at: [0.51, 1.98, 0.5], r: 0.035, mat: brass }); });
  m.part('head', () => { m.box({ x: [-0.84, 0.84], y: [2.9, 3.02], z: [-0.45, 0.5], bevel: 0.04, mat: dark }); m.ext({ pts: [[-0.76, 3.02], [0.76, 3.02], [0.76, 4.42], ...arc(0, 4.42, 0.76, 0, 180, 24, 0.34).slice(1, -1), [-0.76, 4.42]], from: -0.4, to: 0.44, bevel: 0.03, mat: wood, crease: 40 });
    for (const x of [-0.76, 0.76]) m.move(at(x, 3.02, 0.44), () => turned(m, [[0.08, 0], [0.08, 0.1], [0.05, 0.16], [0.055, 0.7], [0.05, 1.24], [0.08, 1.3], [0.08, 1.4]], { n: 22, mat: dark })); });
  m.part('clock', () => m.move(at(0, 3.76, 0.5).multiply(small), () => wallClock(m, 3, brass)));
  m.part('top', () => { for (const [x, y] of [[-0.7, 4.46], [0, 4.74], [0.7, 4.46]]) { m.rod([x, y, 0.1], [x, y + 0.1, 0.1], 0.04, brass); m.ball({ at: [x, y + 0.17, 0.1], r: 0.09, mat: brass }); } });
  return m;
}
export const motion = { seconds: 2, frames: 16, build, slip: 3 };
