/** A six-axle North American freight locomotive, 22 m long, nose to the left. Metres; the rail top is y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { engine, flow, hoses, motor, stepOf, without } from '../../kit/workings.mjs';

export const view = { from: [-24, 6.6, 25], to: [-1.2, 2.0, 0], fov: 36, size: 1500 };
const blue = paint('#12419c', 0.62, 0.35), deep = paint('#0c2c70', 0.55, 0.35), band = paint('#f4b314', 0.55, 0.3), under = paint('#20262f', 0.35, 0.6), rail = paint('#e8b21c', 0.5);
const F = -10.6, B = 10.6; // the ends of the frame

const line = (m, p, z, w = 0.025, mat = M.gap) => m.paint({ p: p.map(q => [...q, z]), n: [0, 0, 1], mat, width: w });
const patch = (m, x0, y0, x1, y1, z, mat) => m.paint({ p: rect(x0, y0, x1, y1).map(q => [...q, z]), n: [0, 0, 1], mat });
const louvres = (m, x0, y0, x1, y1, z, n) => { for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n, h = ((y1 - y0) / n) * 0.3; patch(m, x0, y - h, x1, y + h, z, M.gap); } };

/** A train uses it with its own model and track, and `t`, `seconds` and `speed` to turn the wheels. */
export function build({ m = new Model(), track: rails1 = true, ...roll } = {}) {
  if (rails1) track(m, roll);
  for (const x of [-6.9, 6.9]) truck(m, x, roll);
  frame(m);
  hood(m);
  cab(m);
  rails(m);
  return m;
}

/** Moving, the sleepers slide back under it, one place at a time. */
function track(m, { t = 0, sleepers }) {
  const on = sleepers ? ((t * sleepers) % 1) * 0.6 : 0;
  m.part('track', () => {
    for (let i = 0; i < 40; i++) { const x = -12 + i * 0.6 + on; m.box({ x: [x, x + 0.24], y: [-0.36, -0.18], z: [-1.3, 1.3], bevel: 0.01, mat: paint('#54483d', 0.1), noShadow: true, loop: sleepers }); }
    for (const z of [-0.75, 0.75]) {
      m.box({ x: [-12.1, 11.9], y: [-0.18, -0.03], z: [z - 0.05, z + 0.05], mat: paint('#5a3d2b', 0.2) });
      m.box({ x: [-12.1, 11.9], y: [-0.03, 0], z: [z - 0.036, z + 0.036], mat: M.chrome });
    }
  });
}

function truck(m, cx, { t = 0, seconds = 0, speed = 0 }) {
  const loop = seconds ? Math.round((seconds * speed) / ((2 * Math.PI * 0.53) / 4)) : undefined, deg = loop ? ((t * loop) % 1) * 90 : 0;
  m.part('wheels', () => {
    for (const dx of [-1.85, 0, 1.85]) m.move(at(cx + dx, 0.53), () => {
      m.ext({ pts: circle(0.53, 44), from: 0.69, to: 0.82, bevel: 0.03, mat: M.worn, tag: 'wheel' });
      m.ext({ pts: circle(0.41, 40), from: 0.82, to: 0.84, bevel: 0.01, mat: M.dark, tag: 'wheel' });
      m.rod([0, 0, -0.8], [0, 0, 0.69], 0.1, M.dark);
      if (loop) for (let i = 0; i < 4; i++) { const a = ((i * 90 + deg) * Math.PI) / 180; m.ext({ pts: circle(0.08, 10, 0.3 * Math.cos(a), 0.3 * Math.sin(a)), from: 0.84, to: 0.845, mat: M.gap, loop }); }
      m.ext({ pts: circle(0.53, 32), from: -0.82, to: -0.69, mat: M.dark });
    });
  });
  m.part('trucks', () => {
    m.ext({ pts: round([[-2.65, 0.82], [-2.3, 0.98], [2.3, 0.98], [2.65, 0.82], [2.65, 0.6], [2.2, 0.5], [1.45, 0.62], [0.45, 0.44], [-0.45, 0.44], [-1.45, 0.62], [-2.2, 0.5], [-2.65, 0.6]], 0.09).map(p => [p[0] + cx, p[1]]), from: 0.9, to: 1.06, bevel: 0.03, mat: under });
    for (const dx of [-1.85, 0, 1.85]) {
      m.box({ x: [cx + dx - 0.22, cx + dx + 0.22], y: [0.34, 0.74], z: [1.06, 1.16], bevel: 0.03, r: 0.05, mat: under });
      m.move(at(cx + dx, 0.54), () => { m.ext({ pts: circle(0.13, 24), from: 1.16, to: 1.21, bevel: 0.02, mat: M.steel }); });
    }
    for (const dx of [-0.92, 0.92]) for (const k of [-0.14, 0.14]) for (let i = 0; i < 5; i++) m.move(at(0, 0), () => m.ext({ pts: circle(0.1, 18, cx + dx + k, k * 0).map(p => [p[0], p[1] - 1.12]), axis: 'y', from: 0.63 + i * 0.062, to: 0.67 + i * 0.062, bevel: 0.012, mat: M.steel, noShadow: true }));
    m.rod([cx - 1.4, 1.06, 1.0], [cx - 0.9, 1.06, 1.0], 0.085, M.dark, { bevel: 0.01 });
    m.rod([cx + 0.9, 1.06, 1.0], [cx + 1.4, 1.06, 1.0], 0.085, M.dark, { bevel: 0.01 });
  });
}

function frame(m) {
  m.part('fuel-tank', () => {
    m.ext({ pts: round([[-1.32, 0.62], [-1.12, 0.36], [1.12, 0.36], [1.32, 0.62], [1.32, 1.26], [-1.32, 1.26]], [0.12, 0.15, 0.15, 0.12, 0.02, 0.02]), axis: 'x', from: -3.3, to: 3.3, bevel: 0.05, mat: under });
    m.rod([-2.4, 1.02, 1.36], [-0.2, 1.02, 1.36], 0.13, M.dark, { bevel: 0.04 });
    m.rod([0.3, 1.02, 1.36], [2.5, 1.02, 1.36], 0.13, M.dark, { bevel: 0.04 });
  });
  m.part('frame', () => {
    m.box({ x: [F, B], y: [1.26, 1.56], z: [-1.5, 1.5], bevel: 0.03, mat: deep });
    m.paint({ p: rect(F + 0.05, 1.3, B - 0.05, 1.42).map(q => [...q, 1.5]), n: [0, 0, 1], mat: band });
    // Front: anticlimber, plow, coupler, steps.
    m.box({ x: [F - 0.28, F], y: [1.36, 1.6], z: [-1.35, 1.35], bevel: 0.03, mat: deep });
    m.ext({ pts: [[F - 0.34, 0.2], [F - 0.2, 0.2], [F, 1.0], [F, 1.26], [F - 0.1, 1.26]], from: -1.4, to: 1.4, bevel: 0.02, mat: under });
    m.box({ x: [F - 0.62, F - 0.1], y: [0.82, 1.06], z: [-0.13, 0.13], bevel: 0.03, mat: M.steel });
    m.ext({ pts: round([[-0.34, -0.26], [0.02, -0.26], [0.02, 0.26], [-0.18, 0.26], [-0.2, 0.05], [-0.34, 0.0]], 0.06).map(p => [p[0] + F - 0.62, -p[1]]), axis: 'y', from: 0.78, to: 1.12, bevel: 0.03, mat: M.steel });
    m.box({ x: [B, B + 0.5], y: [0.82, 1.06], z: [-0.13, 0.13], bevel: 0.03, mat: M.steel });
    m.box({ x: [B + 0.4, B + 0.75], y: [0.78, 1.12], z: [-0.24, 0.2], bevel: 0.05, mat: M.steel });
    for (const [x, s] of [[F + 0.06, 1], [B - 0.72, 1]]) for (let i = 0; i < 4; i++) m.box({ x: [x, x + 0.66], y: [0.36 + i * 0.26, 0.4 + i * 0.26], z: [1.2, 1.56 * s], bevel: 0.01, mat: M.steel });
    for (const x of [F + 0.02, F + 0.72, B - 0.76, B - 0.06]) m.box({ x: [x, x + 0.04], y: [0.34, 1.26], z: [1.2, 1.56], bevel: 0.008, mat: deep });
  });
}

function hood(m) {
  const z = 0.9, top = 4.2, x0 = -4.9, x1 = 10.0;
  const profile = round([[-z, 1.56], [z, 1.56], [z, top - 0.12], [z - 0.22, top], [-z + 0.22, top], [-z, top - 0.12]], [0, 0, 0.12, 0.12, 0.12, 0.12]);
  m.part('hood', () => {
    m.ext({ pts: profile, axis: 'x', from: x0, to: x1, bevel: 0.03, mat: blue, tag: 'hood' });
    patch(m, x0 + 0.05, 2.5, x1 - 0.05, 2.78, z, band);
    for (let i = 0; i < 13; i++) { const x = x0 + 0.35 + i * 0.86; if (x > 6.2) break; line(m, [[x, 1.62], [x, 3.55]], z); if (i < 12) patch(m, x + 0.62, 2.95, x + 0.68, 3.1, z, M.black); }
    line(m, [[x0 + 0.1, 3.55], [6.3, 3.55]], z);
    louvres(m, -4.3, 3.64, -2.4, 3.96, z, 5);
    // The equipment box and the wide radiators at the back.
    m.box({ x: [-4.9, -1.9], y: [1.56, 2.3], z: [0.9, 1.22], bevel: 0.03, mat: blue });
    m.ext({ pts: [[-1.42, 3.5], [1.42, 3.5], [1.5, 3.62], [1.5, 4.28], [1.3, 4.44], [-1.3, 4.44], [-1.5, 4.28], [-1.5, 3.62]], axis: 'x', from: 6.3, to: 9.7, bevel: 0.03, mat: blue, over: 'hood' });
    louvres(m, 6.5, 3.68, 7.95, 4.24, 1.5, 9); louvres(m, 8.1, 3.68, 9.5, 4.24, 1.5, 9);
    for (const x of [7.2, 8.8]) {
      m.move(at(0, 0), () => m.ext({ pts: circle(0.62, 40, x, 0), axis: 'y', from: 4.44, to: 4.56, bevel: 0.03, mat: M.dark }));
    }
    for (const x of [3.6, 4.9]) m.ext({ pts: circle(0.45, 36, x, 0), axis: 'y', from: top, to: top + 0.14, bevel: 0.03, mat: M.dark });
    m.box({ x: [0.6, 1.7], y: [top, top + 0.24], z: [-0.3, 0.3], bevel: 0.05, mat: M.black });
    m.box({ x: [-3.6, -1.6], y: [top, top + 0.16], z: [-0.6, 0.6], bevel: 0.05, mat: blue });
  });
}

function cab(m) {
  const w = 1.5;
  m.part('nose', () => {
    m.ext({ pts: round([[-9.55, 1.56], [-7.6, 1.56], [-7.6, 3.2], [-8.7, 3.12], [-9.4, 2.72]], [0.02, 0, 0, 0.15, 0.2]), from: -1.22, to: 1.22, bevel: 0.16, mat: blue, crease: 20 });
    line(m, [[-8.5, 1.66], [-8.5, 2.95]], 1.22);
  });
  m.part('cab', () => {
    const side = round([[-7.95, 1.56], [-4.9, 1.56], [-4.9, 4.26], [-5.1, 4.42], [-7.25, 4.42], [-7.45, 4.3], [-7.95, 3.18]], [0, 0, 0.05, 0.1, 0.1, 0.1, 0.06]);
    m.ext({ pts: side, from: -w, to: w, bevel: 0.05, mat: blue });
    m.paint({ p: rect(-7.9, 2.5, -4.95, 2.78).map(q => [...q, w]), n: [0, 0, 1], mat: band });
    line(m, [[-5.55, 1.62], [-5.55, 3.95], [-5.02, 3.95]], w);
    for (const [x0, x1] of [[-7.15, -6.45], [-6.35, -5.7]]) {
      m.ext({ pts: round(rect(x0 - 0.06, 3.06, x1 + 0.06, 3.96), 0.12), holes: [round(rect(x0, 3.12, x1, 3.9), 0.09)], from: w, to: w + 0.03, bevel: 0.008, mat: M.black });
      m.ext({ pts: round(rect(x0, 3.12, x1, 3.9), 0.09), from: w + 0.004, to: w + 0.012, mat: glassDark });
    }
    // The windshield's two panes, lying on the slant of the cab front.
    const slant = (Math.atan2(4.3 - 3.18, 0.5) * 180) / Math.PI;
    m.move(at(-7.95, 3.18, 0, slant - 90), () => {
      for (const [z0, z1] of [[-1.3, -0.08], [0.08, 1.3]]) {
        m.ext({ pts: round([[-z1, 0.12], [-z0, 0.12], [-z0, 1.04], [-z1, 1.04]], 0.1), axis: 'x', from: -0.03, to: 0.0, bevel: 0.006, mat: M.black });
        m.ext({ pts: round([[-z1 + 0.05, 0.17], [-z0 - 0.05, 0.17], [-z0 - 0.05, 0.99], [-z1 + 0.05, 0.99]], 0.07), axis: 'x', from: -0.04, to: -0.031, mat: glassDark });
      }
    });
    m.ext({ pts: rect(-7.3, -w - 0.06, -4.9, w + 0.06), axis: 'y', from: 4.42, to: 4.48, bevel: 0.02, mat: deep });
    for (const z of [-0.5, -0.2, 0.1]) m.rod([-6.6, 4.6, z], [-6.1, 4.6, z], 0.06, M.steel, { bevel: 0.01 });
  });
  m.part('lights', () => {
    const lamp = (x, y, z, r) => { m.rod([x + 0.12, y, z], [x, y, z], r * 1.25, M.black, { bevel: 0.01 }); m.rod([x, y, z], [x - 0.02, y, z], r, M.lamp, { bevel: 0.008 }); };
    lamp(-9.52, 2.5, -0.12, 0.09); lamp(-9.52, 2.5, 0.12, 0.09);
    for (const z of [-1.02, 1.02]) lamp(-10.95, 1.75, z, 0.1);
  });
}
const glassDark = { color: '#12365a', gloss: 1, clear: true };

function rails(m) {
  m.part('handrails', () => {
    const z = 1.44, y = 2.62, from = -4.7, to = B - 0.1;
    m.rod([from, y, z], [to, y, z], 0.026, rail, { n: 10, noShadow: true });
    for (let i = 0; i <= 10; i++) { const x = from + ((to - from) * i) / 10; m.rod([x, 1.56, z], [x, y, z], 0.022, rail, { n: 8, noShadow: true }); }
    for (const zz of [-1.3, 1.3]) { m.rod([F - 0.16, 1.6, zz], [F - 0.16, 2.6, zz], 0.026, rail, { n: 10, noShadow: true }); }
    for (const [a, b] of [[-1.3, -0.4], [0.4, 1.3]]) m.rod([F - 0.16, 2.6, a], [F - 0.16, 2.6, b], 0.026, rail, { n: 10, noShadow: true });
    m.rod([F + 0.8, 1.56, z], [F + 0.8, 2.6, z], 0.026, rail, { n: 10, noShadow: true });
    m.rod([F + 0.02, 0.5, 1.6], [F + 0.02, 2.4, 1.6], 0.024, rail, { n: 10, noShadow: true });
  });
}

// Eighteen sleepers and thirteen quarter turns of a wheel are the same way along the track.
export const motion = { seconds: 6, frames: 24, build: (t) => build({ t, seconds: 6, speed: 1.804, sleepers: 18 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** A diesel-electric: the engine only turns a generator. Electricity goes down wires to a motor on every axle. */
export function inside(m, { t, loop } = {}) {
  engine(m, { x: [-0.2, 5.7], y: [1.6, 3.95], w: 1.35, n: 8, fan: false, t, loop });
  motor(m, { from: [-0.42, 2.55, 0], to: [-1.95, 2.55, 0], r: 0.78, part: 'generator', ribs: 4 });
  // The bolts on the ends of the generator and the motors, which show that they turn.
  m.part('generator', () => { for (let i = 0; i < 6; i++) { const a = ((i * 60 + stepOf(t, loop, 6)) * Math.PI) / 180, y = 2.55 + 0.4 * Math.sin(a), z = 0.4 * Math.cos(a); m.rod([-1.95, y, z], [-2.03, y, z], 0.09, M.dark, { n: 12, loop }); } });
  m.part('motors', () => { for (const cx of [-6.9, 6.9]) for (const d of [-1.85, 0, 1.85]) for (let i = 0; i < 4; i++) { const a = ((i * 90 + stepOf(t, loop, 4)) * Math.PI) / 180, x = cx + d + 0.45 + 0.19 * Math.cos(a), y = 0.72 + 0.19 * Math.sin(a); m.rod([x, y, 0.62], [x, y, 0.65], 0.055, M.dark, { n: 12, loop }); } });
  for (const cx of [-6.9, 6.9]) for (const d of [-1.85, 0, 1.85]) motor(m, { from: [cx + d + 0.45, 0.72, 0.62], to: [cx + d + 0.45, 0.72, -0.5], r: 0.36, ribs: 3, part: 'motors' });
  const run = (cx) => [[-1.2, 1.85, 0.5], [-1.2, 1.38, 0.55], [cx + (cx < 0 ? 2.6 : -1.7), 1.38, 0.55]];
  for (const cx of [-6.9, 6.9]) { hoses(m, 'wires', [run(cx)], 0.06); hoses(m, 'wires', [[[-1.2, 1.38, 0.55], [cx * 0.5, 1.38, 0.55], [cx + (cx < 0 ? -1.4 : 2.3), 1.38, 0.55]]], 0.06); for (const d of [-1.4, 0.45, 2.3]) hoses(m, 'wires', [[[cx + d, 1.38, 0.55], [cx + d, 1.25, 0.55], [cx + d, 1.06, 0.4]]], 0.05); flow(m, 'wires', [[-1.2, 1.85, 0.5], [-1.2, 1.38, 0.55], [cx + (cx < 0 ? -1.4 : 2.3), 1.38, 0.55]], { t, loop, gap: 0.75, r: 0.1 }); }
  m.part('fans', () => { for (const x of [7.2, 8.8]) { for (let i = 0; i < 10; i++) { const q = ((i * 36 + stepOf(t, loop, 10)) * Math.PI) / 180, c = Math.cos(q), s = Math.sin(q); m.ext({ pts: [[0.1, -0.03], [0.58, -0.11], [0.58, 0.11], [0.1, 0.03]].map(([r, w]) => [x + c * r - s * w, s * r + c * w]), axis: 'y', from: 4.3, to: 4.36, bevel: 0.01, mat: M.steel, loop }); } m.ext({ pts: circle(0.12, 20, x, 0), axis: 'y', from: 4.36, to: 4.46, bevel: 0.02, mat: M.worn }); } });
}
export const views = {
  topics: ['locomotive', 'train', 'train engine', 'diesel train'],
  whole: { says: 'A locomotive is the strong front of a train. It pulls all the cars.' },
  parts: {
    says: 'The driver sits in the cab. Behind it, a long cover hides a huge engine.',
    build: () => without(build(), 'track'),
    shows: [
      { name: 'Nose', hue: 'pink', of: ['nose'], at: [-8.6, 2.2, 1.22], tells: 'It is the front of the train.' },
      { name: 'Cab', hue: 'blue', of: ['cab'], at: [-6.4, 2.1, 1.5], put: [30, 0], tells: 'It is where the driver sits.' },
      { name: 'Engine cover', hue: 'amber', of: ['hood'], at: [1.5, 3.2, 0.9], tells: 'It hides the huge engine.' },
      { name: 'Fuel tank', hue: 'purple', of: ['fuel-tank'], at: [1.0, 0.75, 1.32], tells: 'It holds fuel for the engine.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels', 'trucks'], at: [-6.9, 0.5, 1.16], tells: 'They roll along the rails.' },
    ],
  },
  inside: {
    says: 'The engine turns a generator, and that makes electricity. The electricity runs to motors that turn the wheels.',
    build: () => { const m = build(); inside(m); return without(m, 'track'); },
    motion: { seconds: 6, frames: 24, build: (t) => { const m = build({ t, seconds: 6, speed: 1.67 }); inside(m, { t, loop: 12 }); return without(m, 'track'); } },
    shows: [
      { name: 'Generator', hue: 'purple', of: ['generator'], at: [-1.2, 2.9, 0.68], tells: 'It makes electricity.' },
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [2.7, 3.2, 0.7], tells: 'It burns fuel and turns the generator.' },
      { name: 'Fans', hue: 'blue', of: ['fans'], at: [7.2, 4.42, 0], tells: 'They blow to keep it cool.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [-3.2, 1.38, 0.6], put: [38, 102], tells: 'They carry the electricity.' },
      { name: 'Motors', hue: 'orange', of: ['motors'], at: [-6.45, 0.75, 0.63], tells: 'They turn the wheels.' },
      { name: 'Fuel tank', hue: 'pink', of: ['fuel-tank'], at: [1.5, 0.75, 1.32], tells: 'It holds fuel for the engine.' },
    ],
  },
};
