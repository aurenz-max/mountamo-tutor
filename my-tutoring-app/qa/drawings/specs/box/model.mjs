/** An open cardboard box. Its flaps fold shut and open again. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';

export const view = { from: [-4.2, 5.2, 8], to: [0, 1.0, 0], fov: 27, size: 1000 };
const card = paint('#b98a55', 0.12), inner = paint('#a87a48', 0.1), tape = paint('#d8bd8a', 0.6), W = 1.5, D = 1.15, H = 1.75, T = 0.05;

export function build(t = 0) {
  const m = new Model(), long = through(t, [[0.1, 0], [0.32, 1], [0.62, 1], [0.84, 0]]), short = through(t, [[0, 0], [0.2, 1], [0.76, 1], [0.98, 0]]);
  m.part('box', () => {
    m.box({ x: [-W, W], y: [0, T], z: [-D, D], mat: inner });
    m.box({ x: [-W, W], y: [T, H], z: [-D, -D + T], mat: inner });
    m.box({ x: [W - T, W], y: [T, H], z: [-D + T, D - T], mat: inner });
    m.box({ x: [-W, -W + T], y: [T, H], z: [-D + T, D - T], mat: card });
    m.box({ x: [-W, W], y: [T, H], z: [D - T, D], mat: card });
    m.paint({ p: [[-0.17, H - 0.55, D], [0.17, H - 0.55, D], [0.17, H, D], [-0.17, H, D]], n: [0, 0, 1], mat: tape, opacity: 0.75 });
  });
  // A flap turns on the top edge of its wall: standing out at -a when open, lying flat when shut.
  m.part('flaps', () => {
    for (const s of [-1, 1]) m.move(at(s * W, H + 0.01, 0, s * (-38 + (s > 0 ? 0 : 0) + short * 218) + (s < 0 ? 180 : 0) + (s < 0 ? 0 : 0)), () => m.box({ x: [0.01, D - 0.03], y: [-T / 2, T / 2], z: [-D + 0.03, D - 0.03], mat: card, tag: 'short' }));
    for (const s of [-1, 1]) m.move(at(0, H + 0.03 + 0.05 * long, s * D).multiply(turnX(s * (40 - long * 220))), () => m.box({ x: [-W + 0.01, W - 0.01], y: [-T / 2, T / 2], z: s > 0 ? [0.01, D - 0.02] : [-D + 0.02, -0.01], mat: card, ...(s > 0 ? { over: 'short' } : {}) }));
  });
  return m;
}
export const motion = { seconds: 5, frames: 150, build };

export const views = {
  topics: ['cardboard box', 'cardboard boxes'],
  whole: { says: 'A box holds things.' },
  parts: {
    says: 'Four flaps fold down to shut the box.',
    shows: [
      { name: 'Flaps', hue: 'amber', of: ['flaps'], tells: 'They fold in to close the top.', at: [-0.24, 0.62, 0.29] },
      { name: 'Sides', hue: 'blue', of: ['box'], tells: 'They are flat and stand up straight.', at: [-0.62, 1.41, -0.69] },
    ],
  },
};
