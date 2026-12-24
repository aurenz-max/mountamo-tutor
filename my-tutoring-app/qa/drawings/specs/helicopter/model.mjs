/** A rescue helicopter in the air. Metres; it faces left. */
import * as THREE from 'three';
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { hoses, motor, seat, shaft, tank } from '../../kit/workings.mjs';

export const view = { from: [-13, 5, 17], to: [1.1, 1.9, 0], fov: 32, size: 1000 };
export const ground = false;
const pane = paint('#14304f', 1), red = paint('#cf1f2b', 0.85), white = paint('#e8edf4', 0.75), D = Math.PI / 180, SPIN = 16;
export const motion = { seconds: 6, frames: 24, build };
// x, height of the middle, half height, half width.
const BODY = smooth([[-3.0, 1.15, 0.02, 0.02], [-2.85, 1.18, 0.34, 0.36], [-2.3, 1.3, 0.74, 0.74], [-1.4, 1.45, 1.02, 0.96], [0, 1.5, 1.08, 1.0], [1.1, 1.6, 0.94, 0.86], [2.0, 1.84, 0.56, 0.5], [2.7, 1.98, 0.32, 0.28], [4.4, 2.12, 0.2, 0.17], [6.0, 2.24, 0.14, 0.12]], 44);
const bodyAt = (x) => { const i = Math.max(1, BODY.findIndex(b => b[0] >= x)), a = BODY[i - 1], b = BODY[i], u = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => v + (b[k] - v) * u); };
const skin = (x, deg, out = 0.012) => { const [, c, h, w] = bodyAt(x); return [x, c + (h + out) * Math.sin(deg * D), (w + out) * Math.cos(deg * D)]; };
/** A patch that lies on the body, between two places along it and two angles round it. */
const patch = (m, x0, x1, a0, a1, mat, slope = 0) => mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: 9 }, (_, j) => skin(x0 + ((x1 - x0) * i) / 8 + slope * (1 - i / 8) * (j / 8), a0 + ((a1 - a0) * j) / 8))), { mat, ring: false, both: true, on: 'body', noShadow: true });

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  m.part('skids', () => skid(m, -1, 'far'));
  m.part('body', () => {
    mesh(m, BODY.map(([x, c, h, w]) => Array.from({ length: 44 }, (_, j) => { const a = (j / 44) * 2 * Math.PI; return [x, c + h * Math.sin(a), w * Math.cos(a)]; })), { mat: red, tag: 'body', over: 'far' });
    patch(m, 0.9, 5.7, -26, 4, white); patch(m, -2.2, 0.9, -26, -14, white);
    // The bubble in front, the door's window and the back window.
    patch(m, -2.78, -1.62, 8, 172, pane, 0); patch(m, -1.48, -0.5, -6, 44, pane, 0.12); patch(m, -0.32, 0.62, 2, 42, pane);
    for (const [x0, x1, a0, a1] of [[-0.1, 0.42, -44, -36], [0.07, 0.25, -53, -27]]) patch(m, x0, x1, a0, a1, white);
  });
  m.part('tail', () => {
    m.ext({ pts: round([[5.2, 2.2], [6.1, 2.15], [6.75, 3.35], [6.25, 3.35]], 0.06), from: -0.06, to: 0.06, bevel: 0.03, mat: red, over: 'body', tag: 'fin' });
    m.ext({ pts: [[4.6, -0.75], [5.05, -0.75], [5.05, 0.75], [4.6, 0.75]], axis: 'y', from: 2.1, to: 2.15, bevel: 0.02, mat: white, over: 'body' });
    m.move(at(6.15, 2.75, 0.16), () => { for (let i = 0; i < 4; i++) m.move(at(0, 0, 0, i * 90 + ((t * SPIN * 2) % 1) * 90), () => m.ext({ pts: round(rect(0.05, -0.05, 0.62, 0.05), 0.02), from: 0, to: 0.025, mat: M.graphite, loop: SPIN * 2, over: 'fin', tag: 'small', noShadow: true })); m.ext({ pts: circle(0.09, 20), from: 0, to: 0.08, bevel: 0.02, mat: M.steel, over: 'small' }); });
  });
  m.part('skids', () => skid(m, 1, 'near'));
  m.part('rotor', () => {
    m.box({ x: [-0.75, 1.25], y: [2.35, 2.86], z: [-0.42, 0.42], bevel: 0.14, r: 0.16, mat: red, over: 'body', tag: 'house' });
    m.rod([0.1, 2.8, 0], [0.1, 3.36, 0], 0.09, M.steel, { n: 20, over: 'house', tag: 'mast' });
    m.move(at(0.1, 3.36, 0), () => {
      for (let i = 0; i < 4; i++) m.move(turnY(i * 90 + 20 + ((t * SPIN) % 1) * 90), () => m.ext({ pts: [[0.2, -0.07], [0.7, -0.15], [4.6, -0.15], [4.6, 0.15], [0.7, 0.15], [0.2, 0.07]], axis: 'y', from: 0, to: 0.045, mat: M.graphite, loop: SPIN, over: 'mast', tag: 'blade', noShadow: true }));
      m.move(new THREE.Matrix4(), () => m.lathe({ line: [[0.26, -0.03], [0.26, 0.08], [0.1, 0.2], [0.01, 0.22]], n: 28, mat: M.steel, over: 'blade' }));
    });
  });
  return m;
}

function skid(m, side, tag) {
  const z = side * 1.12, more = { tag, ...(side > 0 && { over: 'body' }) };
  for (const x of [-1.15, 0.75]) tube(m, smooth([[x, 0.75, side * 0.55], [x, 0.4, side * 0.92], [x, 0.0, z]], 8), 0.055, M.steel, { n: 12, ...more });
  tube(m, smooth([[-2.35, 0.24, z], [-2.05, 0.02, z], [-1.3, -0.04, z], [0.4, -0.04, z], [1.75, -0.04, z]], 24), 0.07, M.graphite, { n: 14, ...more });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** One engine turns both rotors, through the gears under the big one and a long shaft in the tail. */
function inside(m) {
  motor(m, { from: [0.62, 2.42, 0], to: [1.75, 2.36, 0], r: 0.27, part: 'engine', ribs: 6 });
  m.part('gears', () => { m.move(at(0.1, 2.02, 0), () => m.lathe({ line: [[0.2, 0], [0.42, 0.06], [0.42, 0.26], [0.34, 0.32], [0.34, 0.5], [0.2, 0.66], [0.13, 0.86]], n: 36, mat: M.steel })); });
  shaft(m, [0.42, 2.14, -0.3], [2.4, 2.1, -0.02], 0.05, 'tail-shaft'); shaft(m, [2.4, 2.1, 0], [5.95, 2.3, 0], 0.05, 'tail-shaft'); shaft(m, [5.95, 2.3, 0], [6.15, 2.75, 0], 0.05, 'tail-shaft');
  tank(m, { x: [0.25, 1.35], y: [0.72, 1.2], z: [-0.6, 0.6], part: 'fuel' });
  hoses(m, 'fuel', [[[1.2, 1.2, 0.3], [1.4, 1.6, 0.35], [1.35, 2.1, 0.2]]], 0.035);
  for (const [x, zs] of [[-1.5, [-0.7, 0.12]], [-0.45, [-0.75, 0.1]]]) for (const z of zs) seat(m, { x, y: 0.98, z: [z, z + 0.58], s: 1.15 });
}
const spins = (s) => s.part === 'rotor' && s.tag !== 'house', small = (s) => s.part === 'tail' && (s.tag === 'small' || s.over === 'small');
export const views = {
  whole: { says: 'A helicopter can go straight up, and it can stay still in the air.' },
  parts: {
    says: 'The big rotor lifts it up. The small tail rotor stops it spinning round.',
    shows: [
      { name: 'Rotor', hue: 'orange', of: [spins], at: [-1.6, 3.38, 0.62], tells: 'It spins fast and lifts the helicopter.' },
      { name: 'Tail rotor', hue: 'purple', of: [small], at: [6.15, 2.75, 0.24], tells: 'It keeps the helicopter pointing straight.' },
      { name: 'Tail', hue: 'pink', of: ['tail'], at: [6.45, 3.2, 0.06], put: [102, 8], tells: 'It holds the small rotor.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [1.7, 1.75, 0.68], tells: 'It is where people sit.' },
      { name: 'Engine cover', hue: 'amber', of: ['rotor'], at: [0.7, 2.6, 0.42], put: [74, 14], tells: 'It covers the engine.' },
      { name: 'Skids', hue: 'cyan', of: ['skids'], at: [0.9, -0.04, 1.14], tells: 'They are feet to land on.' },
    ],
  },
  inside: {
    says: 'One engine turns the big rotor. A long shaft in the tail turns the small rotor too.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Rotor', hue: 'orange', of: [spins, small], at: [-1.6, 3.38, 0.62], tells: 'It spins fast and lifts the helicopter.' },
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [1.35, 2.5, 0.22], put: [72, 20], tells: 'It makes the power.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [0.12, 2.18, 0.42], put: [30, 26], tells: 'They turn the big rotor.' },
      { name: 'Tail shaft', hue: 'cyan', of: ['tail-shaft'], at: [4.0, 2.19, 0.05], put: [92, 46], tells: 'It turns the small rotor.' },
      { name: 'Fuel tank', hue: 'pink', of: ['fuel'], at: [0.95, 0.95, 0.62], tells: 'It holds the fuel for the engine.' },
      { name: 'Seats', hue: 'blue', of: ['seats'], at: [-1.2, 1.5, 0.7], tells: 'They hold the pilot and helpers.' },
    ],
  },
};
