/** A wooden wagon wheel, rolling. Metres; it is seen from its front left and rolls left. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';

export const view = { from: [-1.7, 0.95, 3.1], to: [0, 0.49, 0], fov: 23, size: 900 };
const wood = paint('#b57a3c', 0.32), pale = paint('#cf9a58', 0.32), dark = paint('#7a4c22', 0.25), iron = { color: '#6d737d', metal: 1, gloss: 0.45 };
const R = 0.5, N = 10, SPIN = 10; // one turn in one round of the movement
export const motion = { seconds: 8, frames: 40, build };

export function build(t = 0) {
  const m = new Model(), turn = ((t * SPIN) % 1) * (360 / N);
  m.time = t;
  m.part('wheel', () => m.move(at(0, R), () => {
    // The rim: a wooden ring with an iron band round it.
    m.ext({ pts: circle(R, 96), holes: [circle(R - 0.022, 96).reverse()], from: -0.055, to: 0.055, bevel: 0.006, mat: iron, crease: 60, convex: false, tag: 'band' });
    m.ext({ pts: circle(R - 0.021, 96), holes: [circle(R - 0.105, 80).reverse()], from: -0.05, to: 0.05, bevel: 0.014, mat: wood, crease: 60, convex: false, over: 'band', tag: 'rim' });
    for (let i = 0; i < N; i++) m.move(at(0, 0, 0, (i * 360) / N + turn), () => {
      // A spoke, thick at the hub and slim at the rim; the rim's joints and nails go round with it.
      m.move(at(0, 0, 0, -90), () => m.lathe({ line: [[0.03, 0.09], [0.034, 0.15], [0.027, 0.2], [0.021, 0.32], [0.024, 0.402]], n: 18, mat: pale, loop: SPIN, over: 'rim', tag: 'spoke' }));
      m.move(at(0, 0, 0, 180 / N), () => m.ext({ pts: [[R - 0.104, -0.003], [R - 0.024, -0.003], [R - 0.024, 0.003], [R - 0.104, 0.003]], from: 0.05, to: 0.051, mat: dark, loop: SPIN, on: 'rim', noShadow: true }));
      m.ext({ pts: circle(0.009, 12, R - 0.062, 0), from: 0.05, to: 0.055, mat: M.steel, loop: SPIN, on: 'rim', noShadow: true });
    });
  }));
  m.part('hub', () => m.move(at(0, R), () => {
    m.ext({ pts: circle(0.105, 48), from: -0.09, to: 0.09, bevel: 0.02, mat: wood, crease: 60, over: 'spoke', tag: 'hub' });
    m.ext({ pts: circle(0.075, 44), from: 0.085, to: 0.15, bevel: 0.012, mat: iron, over: 'hub', tag: 'cap' });
    m.ext({ pts: circle(0.042, 36), from: 0.15, to: 0.152, mat: M.gap, on: 'cap' });
  }));
  return m;
}

export const views = {
  topics: ['wagon wheel', 'wagon wheels', 'a wheel', 'wheels work', 'parts of a wheel', 'wooden wheel'],
  whole: { says: 'A wheel rolls, so heavy things are easy to move.' },
  parts: {
    says: 'The hub turns on the axle. The spokes join the hub to the rim.',
    shows: [
      { name: 'Hub', hue: 'pink', of: ['hub'], tells: 'It is the middle, where the axle goes.', at: [-0.02, 0.51, 0.08] },
      { name: 'Spokes', hue: 'cyan', of: [(s) => s.tag === 'spoke'], tells: 'They join the hub to the rim.', at: [-0.05, 0.35, 0] },
      { name: 'Rim', hue: 'amber', of: [(s) => s.tag === 'rim' || s.on === 'rim'], tells: 'It is the big round edge.', at: [0.06, 0.13, 0.14] },
      { name: 'Iron band', hue: 'purple', of: [(s) => s.tag === 'band'], tells: 'It keeps the wood from wearing out.', at: [-0.41, 0.44, -0.22] },
    ],
  },
};
