/** An elevator seen from the hall, its doors half open. Metres; the hall floor is y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { hoses, motor, without } from '../../kit/workings.mjs';

export const view = { from: [-3.4, 2.7, 9.2], to: [0.05, 2.05, -0.3], fov: 32, size: 1000 };
const wall = paint('#b9c4d3', 0.3), trim = { color: '#aab4c2', metal: 1, gloss: 0.7 }, door = { color: '#c3ccd8', metal: 1, gloss: 0.62 }, wood = paint('#b8763e', 0.5), dark = paint('#27303f', 0.5);
const W = 0.62, TOP = 2.2;

/** `down`: how far the car has gone down its shaft. */
export function build({ down = 0 } = {}) {
  const m = new Model();
  m.move(at(0, -down), () => m.part('car', () => {
    m.box({ x: [-1.0, 1.0], y: [0, 0.08], z: [-1.75, -0.24], bevel: 0.01, mat: paint('#5a4a86', 0.4) });
    m.box({ x: [-1.0, 1.0], y: [0.08, 2.4], z: [-1.8, -1.75], mat: wood });
    for (const s of [-1, 1]) m.box({ x: s < 0 ? [-1.05, -1.0] : [1.0, 1.05], y: [0.08, 2.4], z: [-1.75, -0.24], mat: wood });
    m.box({ x: [-1.05, 1.05], y: [2.4, 2.5], z: [-1.8, -0.24], bevel: 0.02, mat: M.steel });
    m.rod([-0.85, 0.95, -1.66], [0.85, 0.95, -1.66], 0.035, M.chrome, { n: 14 });
    m.box({ x: [-0.6, 0.6], y: [2.37, 2.4], z: [-1.2, -0.7], mat: M.lamp });
  }));
  m.part('doors', () => { for (const s of [-1, 1]) { const x = s < 0 ? [-1.0, -0.4] : [0.4, 1.0]; m.box({ x, y: [0.02, TOP + 0.05], z: [-0.16, -0.1], bevel: 0.01, mat: door }); } });
  m.part('wall', () => {
    for (const [x, y] of [[[-1.6, -W], [0, TOP]], [[W, 1.6], [0, TOP]], [[-1.6, 1.6], [TOP, 4.1]]]) m.box({ x, y, z: [-0.06, 0.06], mat: wall });
    for (const [x, y] of [[[-W - 0.1, -W], [0, TOP]], [[W, W + 0.1], [0, TOP]], [[-W - 0.1, W + 0.1], [TOP, TOP + 0.1]]]) m.box({ x, y, z: [0.06, 0.1], bevel: 0.008, mat: trim });
    m.box({ x: [-1.6, 1.6], y: [-0.08, 0], z: [-0.06, 0.95], bevel: 0.01, mat: paint('#7d8796', 0.5) });
  });
  m.part('buttons', () => {
    m.box({ x: [1.0, 1.24], y: [0.92, 1.42], z: [0.06, 0.085], bevel: 0.008, r: 0.03, mat: dark });
    for (const [y, s] of [[1.28, 1], [1.06, -1]]) { m.rod([1.12, y, 0.085], [1.12, y, 0.105], 0.075, M.white, { n: 28, bevel: 0.006 }); m.ext({ pts: [[1.075, y - 0.03 * s], [1.165, y - 0.03 * s], [1.12, y + 0.045 * s]], from: 0.105, to: 0.108, mat: s > 0 ? M.amber : dark }); }
  });
  m.part('sign', () => {
    m.box({ x: [-0.42, 0.42], y: [2.44, 2.76], z: [0.06, 0.1], bevel: 0.012, r: 0.04, mat: dark });
    const lit = { color: '#ffb52e', glow: 1, gloss: 0.4 };
    m.ext({ pts: [[-0.2, 2.52], [-0.02, 2.52], [-0.11, 2.68]].map(([x, y]) => [x - 0.06, y]), from: 0.1, to: 0.105, mat: lit });
    // The number 2.
    for (const y of [2.51, 2.59, 2.67]) m.box({ x: [0.06, 0.2], y: [y - 0.013, y + 0.013], z: [0.1, 0.105], mat: lit });
    m.box({ x: [0.2, 0.226], y: [2.577, 2.683], z: [0.1, 0.105], mat: lit }); m.box({ x: [0.034, 0.06], y: [2.497, 2.603], z: [0.1, 0.105], mat: lit });
  });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** A rope runs from the car, over a wheel that a motor turns, and down to a weight. The weight is moved to the side so that it shows. */
function inside(m, down = 0) {
  m.move(at(0, -down), () => m.part('car', () => { for (const x of [-0.8, 0.8]) m.box({ x: [x - 0.04, x + 0.04], y: [2.5, 2.62], z: [-1.1, -0.9], mat: M.steel }); m.box({ x: [-0.9, 0.9], y: [2.62, 2.7], z: [-1.1, -0.9], bevel: 0.01, mat: M.steel }); }));
  const c = [0.93, 3.42], r = 0.46;
  m.part('wheel', () => m.move(at(...c, 0, (down / (r + 0.06)) * (180 / Math.PI)), () => { m.ext({ pts: circle(r, 40), holes: [0, 1, 2, 3, 4].map(i => circle(0.09, 16, 0.23 * Math.cos(i * 1.2566), 0.23 * Math.sin(i * 1.2566))), from: -1.03, to: -0.95, bevel: 0.01, mat: M.steel }); for (const z of [-1.07, -0.95]) m.ext({ pts: circle(r + 0.04, 40), holes: [circle(r - 0.05, 36)], from: z, to: z + 0.04, bevel: 0.008, mat: M.worn, convex: false }); }));
  motor(m, { from: [c[0], c[1], -0.86], to: [c[0], c[1], -0.36], r: 0.24, ribs: 4 });
  const arc = Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [c[0] + (r + 0.06) * Math.cos(a), c[1] + (r + 0.06) * Math.sin(a), -1.0]; });
  hoses(m, 'rope', [[[c[0] - r - 0.06, 2.7 - down, -1.0], [c[0] - r - 0.06, 3.2, -1.0], ...arc, [c[0] + r + 0.06, 3.0 + down * 0.05, -1.0], [c[0] + r + 0.06, 1.5 + down, -1.0]]], 0.025);
  m.move(at(0, down), () => m.part('weight', () => { for (let i = 0; i < 5; i++) m.box({ x: [1.3, 1.6], y: [0.5 + i * 0.22, 0.69 + i * 0.22], z: [-1.3, -0.7], bevel: 0.02, mat: M.steel }); }));
}
export const views = {
  topics: ['elevator'],
  whole: { says: 'An elevator is a little room that carries people up and down.' },
  parts: {
    says: 'Push a button and the elevator comes to you. The doors slide open to let you in.',
    shows: [
      { name: 'Floor sign', hue: 'purple', of: ['sign'], at: [0.35, 2.7, 0.1], tells: 'It shows which floor it is at.' },
      { name: 'Doors', hue: 'blue', of: ['doors'], at: [-0.5, 1.7, -0.1], tells: 'They slide open and shut.' },
      { name: 'Buttons', hue: 'amber', of: ['buttons'], at: [1.12, 1.28, 0.11], tells: 'They call the elevator to you.' },
      { name: 'Car', hue: 'cyan', of: ['car'], at: [0.3, 1.4, -1.75], tells: 'It is the room you ride in.' },
    ],
  },
  inside: {
    says: 'A motor turns a wheel, and the wheel pulls the rope. The heavy weight goes down as the car goes up.',
    build: () => { const m = build(); inside(m); return without(m, 'doors'); },
    motion: { seconds: 8, frames: 40, travels: true, build: (t) => { const down = through(t, [[0.06, 0], [0.44, 1.3], [0.56, 1.3], [0.94, 0]]), m = build({ down }); inside(m, down); return without(m, 'doors'); } },
    shows: [
      { name: 'Wheel', hue: 'pink', of: ['wheel'], at: [0.62, 3.65, -0.94], tells: 'It turns and moves the rope.' },
      { name: 'Motor', hue: 'purple', of: ['motor'], at: [0.93, 3.42, -0.36], tells: 'It turns the wheel.' },
      { name: 'Rope', hue: 'amber', of: ['rope'], at: [0.41, 3.05, -1.0], tells: 'It pulls the car up.' },
      { name: 'Weight', hue: 'orange', of: ['weight'], at: [1.45, 1.0, -0.7], tells: 'It goes down to help lift.' },
      { name: 'Car', hue: 'blue', of: ['car'], at: [-0.5, 1.5, -1.75], tells: 'It is the room you ride in.' },
    ],
  },
};
