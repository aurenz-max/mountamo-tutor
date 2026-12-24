/** A red front door in its frame. Decimetres times five. */
import { Model, at, rect, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-2.6, 2.6, 9.5], to: [0, 1.42, 0], fov: 22, size: 900 };
const white = paint('#d3d8df', 0.35), red = paint('#a81020', 0.5), dark = paint('#6d0812', 0.4), brass = { color: '#dba520', metal: 1, gloss: 0.8 };

export function build(t = 0) {
  const m = new Model(), W = 0.72, H = 2.65, open = -46 * through(t, [[0, 0], [0.12, 0], [0.42, 1], [0.6, 1], [0.9, 0], [1, 0]]);
  m.part('room', () => m.box({ x: [-W, W], y: [0.08, H], z: [-0.16, -0.14], mat: { color: '#e8b45a', glow: 0.5, gloss: 0 }, tag: 'room' }));
  m.part('frame', () => { const o = { bevel: 0.025, mat: white, over: 'room', tag: 'frame' }; for (const s of [-1, 1]) m.box({ x: s < 0 ? [-W - 0.2, -W] : [W, W + 0.2], y: [0.08, H], z: [-0.14, 0.12], ...o }); m.box({ x: [-W - 0.27, W + 0.27], y: [H, H + 0.22], z: [-0.14, 0.17], ...o }); m.box({ x: [-W - 0.3, W + 0.3], y: [0, 0.08], z: [-0.16, 0.42], bevel: 0.02, mat: paint('#8b929c', 0.1), over: 'room', tag: 'step' }); });
  // It hangs on the right side and opens out towards the child.
  m.part('door', () => m.move(at(W - 0.01, 0, 0.04).multiply(turnY(-open)), () => {
    const o = { over: ['room', 'frame', 'step'] }, X = -2 * W + 0.02;
    m.box({ x: [X, 0], y: [0.1, H - 0.01], z: [-0.05, 0.05], bevel: 0.012, mat: red, ...o, tag: 'door' });
    for (const [a, b] of [[X + 0.14, X / 2 - 0.06], [X / 2 + 0.06, -0.14]]) for (const [c, d] of [[0.3, 1.02], [1.22, 1.95], [2.1, 2.46]]) { const q = (k) => rect(a + k, c + k, b - k, d - k).map(p => [...p, 0.05]); m.paint({ p: q(0), n: [0, 0, 1], mat: dark }); m.paint({ p: q(0.045), n: [0, 0, 1], mat: red }); m.paint({ p: [q(0.045)[3], q(0.045)[0], q(0.045)[1]], n: [0, 0, 1], mat: paint('#d84a56', 0.4), width: 0.012 }); }
    m.move(at(X + 0.12, 1.12, 0.05).multiply(turnX(90)), () => turned(m, smooth([[0.07, 0], [0.075, 0.02], [0.03, 0.035], [0.03, 0.07], [0.08, 0.1], [0.09, 0.14], [0.06, 0.18], [0.001, 0.19]], 20), { n: 24, mat: brass, over: 'door' }));
  }));
  return m;
}
export const motion = { seconds: 4, frames: 24, build, slip: 3 };

/** Three hinges on the right, and on the left the latch that the knob pulls out of the frame. */
function inside(m) {
  const steel = paint('#c3ccd8', 0.8), W = 0.72, X = -2 * W + 0.02;
  m.move(at(W - 0.01, 0, 0.04), () => {
    m.part('hinges', () => { for (const y of [0.42, 1.38, 2.3]) { m.rod([0.01, y - 0.16, 0.07], [0.01, y + 0.16, 0.07], 0.035, steel, { n: 20, tag: 'pin' }); m.box({ x: [-0.17, 0], y: [y - 0.14, y + 0.14], z: [0.03, 0.05], bevel: 0.006, mat: steel }); m.box({ x: [0.03, 0.17], y: [y - 0.14, y + 0.14], z: [0.03, 0.05], bevel: 0.006, mat: steel }); } });
    m.part('latch', () => { m.box({ x: [X - 0.11, X + 0.04], y: [1.05, 1.19], z: [-0.03, 0.03], bevel: 0.012, mat: steel }); m.box({ x: [X + 0.04, X + 0.34], y: [1.09, 1.15], z: [-0.02, 0.02], bevel: 0.008, mat: steel }); });
    m.part('spring', () => coil(m, [X + 0.35, 1.12, 0], [X + 0.6, 1.12, 0], 0.055, 5, 0.014, steel));
  });
}
const knob = (s) => s.part === 'door' && s.tag !== 'door';

export const views = {
  topics: ['a door', 'doors', 'front door', 'door knob', 'door hinge'],
  whole: { says: 'A door swings open to let you in.' },
  parts: {
    says: 'Turn the knob and pull. The door swings in its frame.',
    shows: [
      { name: 'Knob', hue: 'amber', of: [knob], tells: 'It turns to open the door.', at: [-0.56, 1.04, 0.2] },
      { name: 'Door', hue: 'blue', of: ['door'], tells: 'It swings open and shut.', at: [0, 1.62, 0.01] },
      { name: 'Step', hue: 'orange', of: [(s) => s.tag === 'step'], tells: 'It is where you stand to knock.', at: [-0.6, -0.03, -0.03] },
      { name: 'Frame', hue: 'purple', of: ['frame'], tells: 'It holds the door in the wall.', at: [-0.77, 2.73, -0.32] },
    ],
  },
  inside: {
    says: 'The door swings on its hinges. The knob pulls the latch out of the frame, and the spring pushes it back.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Knob', hue: 'amber', of: [knob], tells: 'It pulls the latch when you turn it.', at: [-0.56, 1.04, 0.2] },
      { name: 'Latch', hue: 'orange', of: ['latch'], tells: 'It slides into the frame and holds.', at: [-0.74, 1.11, 0.01], put: [6, 40] },
      { name: 'Spring', hue: 'purple', of: ['spring'], tells: 'It pushes the latch back out.', at: [-0.32, 1.13, 0.02] },
      { name: 'Hinges', hue: 'blue', of: ['hinges'], tells: 'They let the door swing.', at: [0.75, 2.29, -0.02] },
    ],
  },
};
