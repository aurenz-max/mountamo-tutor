/** A short submarine, about 24 m long, nose to the left. Metres; the middle of the hull is y = 0. It hangs in the water. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { battery, flow, hoses, motor, seat, shaft, tank, without } from '../../kit/workings.mjs';

export const view = { from: [-30, 9, 34], to: [0.4, 0.9, 0], fov: 32, size: 1200 };
export const ground = false;
const navy = paint('#2c5f8f', 0.65), deep = paint('#1b3f63', 0.6), belly = paint('#a83a34', 0.5), brass = { color: '#d9a441', metal: 1, gloss: 0.8 }, R = 2.2;
/** The hull from nose to tail: [radius, x]. */
const LINE = [[0, -11.6], [0.7, -11.42], [1.25, -11], [1.7, -10.3], [2.0, -9.4], [2.16, -8.4], [R, -7.2], [R, 5.2], [2.08, 6.6], [1.8, 8.1], [1.36, 9.6], [0.85, 11], [0.45, 11.9]];

/** `spin`: how far round the propeller is, in degrees. */
export function build({ spin = 0, m = new Model() } = {}) {
  m.part('hull', () => {
    // In sections with a dark joint between them, as a real hull is welded together.
    const turn = (line, mat) => m.move(at(0, 0, 0, 90), () => m.lathe({ line: [...line].reverse().map(([r, x]) => [r, -x]), mat, n: 64, tag: 'hull' }));
    const joints = [-6.9, -3.2, 3.4, 5.13];
    turn([...LINE.filter(([, x]) => x < joints[0]), [R, joints[0]]], navy);
    joints.forEach((x, i) => { turn([[R + 0.03, x], [R + 0.03, x + 0.07]], deep); turn(i < 3 ? [[R, x + 0.07], [R, joints[i + 1]]] : LINE.filter(([, q]) => q > x), navy); });
  });
  m.part('windows', () => { for (const x of [-7.9, -5.2, -1.6, 0.6, 2.4, 4.5]) { const r = x < -7.2 ? 2.18 : R, a = 0.24; m.rod([x, r * Math.sin(a), r * Math.cos(a) - 0.05], [x, r * Math.sin(a) + 0.03, r * Math.cos(a) + 0.1], 0.38, brass, { n: 32, bevel: 0.03, over: 'hull' }); m.rod([x, r * Math.sin(a) + 0.03, r * Math.cos(a) + 0.1], [x, r * Math.sin(a) + 0.033, r * Math.cos(a) + 0.12], 0.27, M.lamp, { n: 28 }); } });
  m.part('tower', () => {
    const plan = round([[-3.9, 0], [-3.1, 0.72], [-1.2, 0.8], [0.9, 0.42], [1.5, 0], [0.9, -0.42], [-1.2, -0.8], [-3.1, -0.72]], [0.5, 0.6, 0.6, 0.4, 0.1, 0.4, 0.6, 0.6]);
    m.ext({ pts: plan, axis: 'y', from: 2.06, to: 4.5, bevel: 0.1, mat: navy, over: 'hull' });
    m.box({ x: [-2.9, -1.3], y: [2.85, 2.98], z: [0.82, 2.1], bevel: 0.04, mat: deep }); m.box({ x: [-2.9, -1.3], y: [2.85, 2.98], z: [-2.1, -0.82], bevel: 0.04, mat: deep });
  });
  m.part('periscope', () => { m.rod([-1.9, 4.5, 0], [-1.9, 6.3, 0], 0.13, M.steel, { n: 20 }); m.box({ x: [-2.28, -1.72], y: [6.3, 6.68], z: [-0.18, 0.18], bevel: 0.04, r: 0.08, mat: M.steel }); m.rod([-2.34, 6.49, 0], [-2.28, 6.49, 0], 0.13, M.lamp); m.rod([-0.7, 4.5, 0], [-0.7, 5.7, 0], 0.06, M.steel, { n: 12 }); });
  m.part('fins', () => {
    m.ext({ pts: round([[9.0, 1.42], [10.7, 0.86], [11.1, 2.9], [10.0, 2.9]], 0.15), from: -0.09, to: 0.09, bevel: 0.03, mat: deep });
    m.ext({ pts: round([[9.0, -1.42], [10.7, -0.86], [11.1, -2.9], [10.0, -2.9]], 0.15), from: -0.09, to: 0.09, bevel: 0.03, mat: deep });
    for (const s of [-1, 1]) m.ext({ pts: round([[9.2, -s * 1.44], [10.7, -s * 0.95], [11.1, -s * 3.0], [10.1, -s * 3.0]], 0.15), axis: 'y', from: -0.09, to: 0.09, bevel: 0.03, mat: deep });
  });
  m.part('propeller', () => {
    m.rod([11.9, 0, 0], [12.7, 0, 0], 0.32, brass, { n: 28, bevel: 0.08 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * Math.PI + 0.3 + (spin * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); m.ext({ pts: round([[0.34, -0.16], [0.9, -0.42], [1.55, -0.34], [1.66, 0.05], [1.3, 0.36], [0.7, 0.3], [0.34, 0.16]], 0.14).map(([r, w]) => [c * r - s * w, s * r + c * w]), axis: 'x', from: 12.24, to: 12.34, bevel: 0.03, mat: brass }); }
  });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** Water let into the tanks makes it heavy enough to sink. Batteries feed the motor that turns the propeller. */
function inside(m) {
  for (const x of [[-9.3, -7.6], [-3.4, 0.4], [5.4, 7.5]]) tank(m, { x, y: [-1.6, -0.9], z: [-0.8, 0.8], part: 'ballast' });
  battery(m, { x: [1.0, 4.9], y: [-1.7, -0.85], z: [-0.8, 0.8], cells: 7, posts: false });
  m.part('floor', () => m.box({ x: [-7.6, 5.0], y: [-0.72, -0.62], z: [-1.5, 1.5], bevel: 0.02, mat: M.steel }));
  motor(m, { from: [6.0, 0, 0], to: [8.4, 0, 0], r: 0.8, ribs: 5 });
  shaft(m, [8.5, 0, 0], [11.9, 0, 0], 0.13, 'motor');
  hoses(m, 'battery', [[[4.0, -0.82, 0.5], [4.4, -0.1, 0.6], [5.3, 0.2, 0.6], [6.4, 0.72, 0.4]]], 0.08);
  for (const x of [-4.6, -3.0]) seat(m, { x, y: -0.35, z: [-0.35, 0.45], s: 1.5, part: 'control' });
  m.part('control', () => { m.box({ x: [-6.2, -5.6], y: [-0.6, 0.55], z: [-0.7, 0.9], bevel: 0.05, r: 0.08, mat: M.steel }); m.ext({ pts: [[-6.2, 0.55], [-5.6, 0.55], [-6.0, 1.15], [-6.2, 1.15]], from: -0.7, to: 0.9, bevel: 0.03, mat: M.worn }); });
  m.part('periscope', () => { m.rod([-1.9, 0.55, 0], [-1.9, 4.5, 0], 0.13, M.steel, { n: 20 }); m.box({ x: [-2.1, -1.7], y: [0.25, 0.6], z: [-0.18, 0.18], bevel: 0.04, mat: M.steel }); m.rod([-1.9, 0.4, -0.55], [-1.9, 0.4, 0.55], 0.06, M.worn, { n: 12 }); });
  m.part('beds', () => { for (const y of [-0.3, 0.5]) { m.box({ x: [0.6, 3.6], y: [y, y + 0.14], z: [-0.7, 0.4], bevel: 0.03, mat: M.steel }); m.box({ x: [2.9, 3.5], y: [y + 0.14, y + 0.32], z: [-0.6, 0.3], bevel: 0.06, r: 0.06, mat: M.white }); } for (const x of [0.55, 3.62]) m.rod([x, -0.6, 0.4], [x, 1.1, 0.4], 0.05, M.steel, { n: 10 }); });
}
/** Sea water comes into the tanks and it sinks; air pushes the water out again and it comes up. */
function dive(t) {
  const full = through(t, [[0.05, 0], [0.34, 1], [0.58, 1], [0.86, 0]]), sunk = through(t, [[0.1, 0], [0.45, 1.5], [0.6, 1.5], [0.98, 0]]), m = new Model();
  m.move(at(0, -sunk), () => {
    build({ spin: t * 720, m }); inside(m);
    for (const [a, b] of [[-9.3, -7.6], [-3.4, 0.4], [5.4, 7.5]]) {
      m.part('ballast', () => m.box({ x: [a + 0.12, b - 0.12], y: [-1.53, -1.52 + 0.55 * full], z: [0.84, 0.87], mat: M.white, bead: true, noShadow: true }));
      const x = (a + b) / 2, out = [[x, -3.2, 0.9], [x, -1.75, 0.9]];
      flow(m, 'ballast', out, { t, during: [0.04, 0.34], takes: 0.09, gap: 0.8, r: 0.13 }); flow(m, 'ballast', [...out].reverse(), { t, during: [0.58, 0.88], takes: 0.09, gap: 0.8, r: 0.13 });
    }
  });
  return without(m, 'windows');
}
export const views = {
  whole: { says: 'A submarine is a boat that can dive under the sea.' },
  parts: {
    says: 'The strong round hull keeps the water out. The propeller at the back pushes it along.',
    shows: [
      { name: 'Hull', hue: 'blue', of: ['hull'], at: [-3.6, -0.6, 2.1], tells: 'It keeps the water out.' },
      { name: 'Tower', hue: 'purple', of: ['tower'], at: [-2.2, 3.7, 0.78], tells: 'It is where people climb in.' },
      { name: 'Periscope', hue: 'amber', of: ['periscope'], at: [-1.9, 5.7, 0.13], tells: 'It lets them look above the water.' },
      { name: 'Windows', hue: 'cyan', of: ['windows'], at: [-5.2, 0.55, 2.24], tells: 'They let you look at the fish.' },
      { name: 'Fins', hue: 'pink', of: ['fins'], at: [10.5, 2.3, 0.09], tells: 'They steer it up, down and around.' },
      { name: 'Propeller', hue: 'orange', of: ['propeller'], at: [12.3, -0.9, 0.55], tells: 'It spins and pushes the submarine.' },
    ],
  },
  inside: {
    says: 'To dive, it lets sea water into its tanks and gets heavy. To come up, it blows the water out.',
    build: () => { const m = build(); inside(m); return without(m, 'windows'); },
    motion: { seconds: 11, frames: 72, turn: 14, travels: true, build: dive },
    shows: [
      { name: 'Water tanks', hue: 'cyan', of: ['ballast'], at: [-2.2, -1.3, 0.82], tells: 'They fill with water to make it sink.' },
      { name: 'Batteries', hue: 'amber', of: ['battery'], at: [3.4, -1.3, 0.82], tells: 'They give power to the motor.' },
      { name: 'Motor', hue: 'purple', of: ['motor'], at: [7.0, 0.3, 0.75], tells: 'It turns the propeller.' },
      { name: 'Propeller', hue: 'orange', of: ['propeller'], at: [12.3, -0.9, 0.55], tells: 'It pushes the submarine along.' },
      { name: 'Periscope', hue: 'pink', of: ['periscope'], at: [-1.9, 3.6, 0.13], tells: 'It lets them look above the water.' },
      { name: 'Control room', hue: 'blue', of: ['control'], at: [-5.9, 0.3, 0.9], tells: 'It is where people steer.' },
    ],
  },
};
