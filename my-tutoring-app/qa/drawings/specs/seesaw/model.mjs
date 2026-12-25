/** A playground seesaw, resting on one end. Metres. */
import { at, round, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 2.2, 10], to: [0, 0.6, 0], fov: 26, size: 950 };
const red = paint('#c0182a', 0.5), yellow = paint('#e0a106', 0.5), blue = paint('#1b62b8', 0.5), steel = { color: '#b0b9c5', metal: 1, gloss: 0.7 }, TILT = 13;

/** One end goes down, rests a moment, and then the other. */
export function build(t = 0) {
  const m = new Model(), tilt = TILT * Math.sin((Math.PI / 2) * Math.cos(2 * Math.PI * t));
  m.part('stand', () => { for (const z of [-0.26, 0.26]) m.ext({ pts: round([[-0.5, 0], [0.5, 0], [0.12, 0.66], [-0.12, 0.66]], 0.06), from: z - 0.05, to: z + 0.05, bevel: 0.015, mat: blue, tag: z < 0 ? 'back' : 'front', over: z < 0 ? undefined : ['back', 'board', 'axle'] }); });
  m.part('pivot', () => m.rod([0, 0.56, -0.36], [0, 0.56, 0.36], 0.06, steel, { over: 'back', tag: 'axle' }));
  m.part('pivot', () => m.rod([0, 0.56, 0.31], [0, 0.56, 0.36], 0.085, steel, { over: ['front', 'axle', 'back'], bevel: 0.01 }));
  m.move(at(0, 0.56, 0, tilt), () => {
    m.part('board', () => m.box({ x: [-2.2, 2.2], y: [0.05, 0.13], z: [-0.16, 0.16], r: 0.03, bevel: 0.02, mat: yellow, over: ['back', 'axle'], tag: 'board' }));
    for (const s of [-1, 1]) {
      m.part('seats', () => { m.box({ x: [s * 1.86 - 0.24, s * 1.86 + 0.24], y: [0.13, 0.19], z: [-0.2, 0.2], r: 0.03, bevel: 0.02, mat: red, over: 'board', tag: 'seat' }); });
      m.part('handles', () => { const x = s * 1.5; m.hose({ pts: smooth([[x, 0.12, -0.11], [x, 0.42, -0.11], [x, 0.5, -0.05], [x, 0.5, 0.05], [x, 0.42, 0.11], [x, 0.12, 0.11]], 24), r: 0.028, mat: steel, over: ['board', 'seat'] }); });
    }
  });
  return m;
}
export const motion = { seconds: 4, frames: 32, build };

export const views = {
  topics: ['seesaw', 'seesaws', 'see saw', 'teeter totter', 'lever', 'levers'],
  whole: { says: 'One side goes down and the other goes up!' },
  parts: {
    says: 'Push down on one side, and the other side goes up. A heavier friend can sit nearer the middle to make it fair.',
    shows: [
      { name: 'Seats', hue: 'pink', of: ['seats'], tells: 'They go up and down.', at: [-1.96, 0.22, -0.27] },
      { name: 'Handles', hue: 'cyan', of: ['handles'], tells: 'They are for holding on tight.', at: [1.35, 1.1, 0.23] },
      { name: 'Board', hue: 'amber', of: ['board'], tells: 'It is long and tips both ways.', at: [-1.37, 0.3, -0.19] },
      { name: 'Pivot', hue: 'orange', of: ['pivot'], tells: 'It is the middle, where the board turns.', at: [0.03, 0.53, 0.18] },
      { name: 'Stand', hue: 'blue', of: ['stand'], tells: 'It holds the middle up.', at: [-0.14, 0.22, -0.01] },
    ],
  },
};
