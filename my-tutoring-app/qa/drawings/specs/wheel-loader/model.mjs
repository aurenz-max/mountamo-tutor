/** A wheel loader: it scoops gravel, lifts it high and tips it out. Metres; it faces left. */
import { Model, at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { ROCK, dice, glassDark, heap, line, lump, pin, ram, through, vents, wheel } from '../../kit/parts.mjs';
import { axle, engine, gearbox, hoses, pump, shaft, without } from '../../kit/workings.mjs';

export const view = { from: [-11.5, 4.6, 14.5], to: [-1.0, 2.0, 0], fov: 32, size: 1000 };
const D = Math.PI / 180, yellow = M.digger, PIVOT = [-0.55, 2.0], L = 3.0, W = 1.42;
const armOf = (t) => through(t, [[0.08, -31], [0.18, -31], [0.46, 34], [0.68, 34], [0.94, -31]]);
const tiltOf = (t) => through(t, [[0.05, 0], [0.18, 42], [0.48, 46], [0.6, -48], [0.7, -48], [0.92, 0]]);
export const motion = { seconds: 11, frames: 66, turn: 12, build };

export function build(t = 0.4) {
  const m = new Model(), a = armOf(t), tilt = tiltOf(t);
  m.time = t;
  for (const side of [-1, 1]) for (const x of [-1.6, 1.6]) wheel(m, { x, r: 0.8, z: 1.3, side, width: 0.6, rim: yellow, dish: yellow, bolts: 12 });
  rear(m);
  front(m, a, tilt, t);
  m.part('pile', () => { heap(m, { x: -4.9, rx: 1.15, rz: 1.5, h: 0.8, mats: ROCK, count: 80, size: 0.17 }); });
  return m;
}

function rear(m) {
  m.part('body', () => {
    m.box({ x: [-0.2, 2.9], y: [0.75, 1.3], z: [-0.6, 0.6], bevel: 0.04, mat: M.frame });
    m.ext({ pts: round([[0.95, 1.2], [3.05, 1.2], [3.1, 1.95], [2.9, 2.2], [0.95, 2.3]], [0, 0.08, 0.15, 0.15, 0]), from: -0.85, to: 0.85, bevel: 0.07, mat: yellow });
    line(m, [[1.75, 1.3], [1.75, 2.22]], 0.85); vents(m, 1.9, 1.5, 2.85, 1.98, 0.85, 7);
    m.box({ x: [2.6, 3.2], y: [0.75, 1.25], z: [-0.95, 0.95], bevel: 0.1, mat: M.graphite });
    m.rod([1.5, 2.25, -0.35], [1.5, 2.85, -0.35], 0.07, M.dark, { bevel: 0.01 });
    for (const [a, b] of [[-1.3, -0.72], [0.72, 1.32]]) m.ext({ pts: [[0.72, 1.3], [0.98, 1.68], [2.25, 1.68], [2.5, 1.3], [2.42, 1.26], [2.18, 1.6], [1.04, 1.6], [0.8, 1.26]], from: a, to: b, bevel: 0.02, mat: yellow, convex: false, crease: 40 });
    for (let i = 0; i < 3; i++) m.box({ x: [-0.05, 0.6], y: [0.5 + i * 0.3, 0.56 + i * 0.3], z: [0.8, 1.15], bevel: 0.015, mat: M.steel });
    m.box({ x: [-0.1, 0.7], y: [1.24, 1.34], z: [-1.0, 1.15], bevel: 0.02, mat: M.graphite });
  });
  const w = 0.78, y0 = 1.34, y1 = 3.12;
  m.part('cab', () => {
    m.ext({ pts: round([[-0.35, y0], [0.92, y0], [0.92, y1], [-0.18, y1], [-0.42, 2.0]], [0.04, 0, 0.08, 0.1, 0.05]), from: -w, to: w, bevel: 0.04, mat: M.black, tag: 'cab' });
    for (const q of [[[-0.3, 1.62], [0.3, 1.62], [0.3, 2.98], [-0.1, 2.98], [-0.31, 2.02]], [[0.38, 1.9], [0.82, 1.9], [0.82, 2.98], [0.38, 2.98]]]) m.ext({ pts: round(q, 0.06), from: w, to: w + 0.008, mat: glassDark, on: 'cab' });
    m.move(at(-0.42, 2.0, 0, Math.atan2(1.12, 0.24) / D - 90), () => m.ext({ pts: round(rect(-0.68, 0.02, 0.68, 1.02), 0.07), axis: 'x', from: -0.012, to: -0.003, mat: glassDark, on: 'cab' }));
    m.ext({ pts: round(rect(-0.42, -0.92, 1.02, 0.92), 0.12), axis: 'y', from: y1, to: y1 + 0.1, bevel: 0.03, mat: yellow });
    m.rod([0.7, y1 + 0.1, 0.5], [0.7, y1 + 0.26, 0.5], 0.06, M.amber, { bevel: 0.02 });
    for (const z of [-0.68, 0.68]) m.rod([-0.36, y1 + 0.17, z], [-0.46, y1 + 0.17, z], 0.08, M.lamp, { bevel: 0.015 });
  });
}

function front(m, a, tilt, t) {
  m.part('body', () => {
    m.box({ x: [-2.0, -0.45], y: [0.7, 1.2], z: [-0.5, 0.5], bevel: 0.04, mat: yellow });
    for (const z of [-0.5, 0.38]) m.ext({ pts: round([[-1.5, 1.2], [-0.42, 1.2], [-0.38, 2.2], [-0.75, 2.2]], [0, 0, 0.14, 0.14]), from: z, to: z + 0.12, bevel: 0.02, mat: yellow });
  });
  // The arm's own way: x runs forward along it.
  const c = Math.cos((180 - a) * D), s = Math.sin((180 - a) * D), A = (x, y) => [PIVOT[0] + x * c + y * s, PIVOT[1] + x * s - y * c];
  const end = A(L, 0), deg = tilt, q = -deg * D, K = (x, y) => [end[0] + x * Math.cos(q) - y * Math.sin(q), end[1] + x * Math.sin(q) + y * Math.cos(q)];
  m.part('arm', () => {
    for (const z of [-0.78, 0.64]) m.ext({ pts: round([[-0.15, -0.16], [1.2, -0.34], [2.0, -0.28], [L + 0.12, -0.13], [L + 0.12, 0.13], [2.0, 0.14], [1.3, 0.16], [-0.15, 0.16]], [0.14, 0.4, 0.4, 0.12, 0.12, 0.3, 0.3, 0.14]).map(p => A(p[0], p[1])), from: z, to: z + 0.14, bevel: 0.025, mat: yellow, convex: false, crease: 24 });
    m.rod([...A(2.1, -0.06), -0.64], [...A(2.1, -0.06), 0.64], 0.12, yellow, { n: 24 });
    for (const z of [-0.57, 0.57]) ram(m, [-1.15, 1.0], A(1.35, -0.18), z, 0.075, 0.95, M.graphite);
    ram(m, [-0.7, 2.12], K(0.06, 0.62), 0, 0.085, 1.5, M.graphite);
    m.move(at(...PIVOT), () => pin(m, 0, 0, 0.11, 0.78));
  });
  m.part('bucket', () => m.move(at(...end, 0, -deg), () => {
    const shell = round([[0.12, 0.72], [0.12, -0.05], [-0.1, -0.42], [-1.15, -0.42], [-1.15, -0.36], [-0.14, -0.35], [0.04, -0.02], [0.04, 0.72]], [0, 0.3, 0.25, 0, 0, 0.2, 0.26, 0]), side = round([[0.12, 0.72], [0.12, -0.05], [-0.1, -0.42], [-1.15, -0.42], [-0.7, 0.3], [-0.2, 0.72]], [0.02, 0.3, 0.25, 0.02, 0.2, 0.05]);
    m.ext({ pts: side, from: -W, to: -W + 0.05, bevel: 0.01, mat: yellow });
    m.ext({ pts: shell, from: -W + 0.05, to: W - 0.05, mat: yellow, convex: false, crease: 40 });
    m.ext({ pts: side, from: W - 0.05, to: W, bevel: 0.012, mat: yellow });
    m.box({ x: [-1.3, -1.12], y: [-0.44, -0.4], z: [-W, W], bevel: 0.008, mat: M.worn });
    for (let i = 0; i < 8; i++) { const z = -W + 0.14 + i * ((2 * W - 0.28) / 7); m.ext({ pts: [[-1.44, -0.44], [-1.15, -0.46], [-1.15, -0.36]], from: z - 0.05, to: z + 0.05, bevel: 0.012, mat: M.worn }); }
    for (const z of [-0.1, 0.04]) m.ext({ pts: round([[0.12, 0.35], [0.12, 0.8], [-0.02, 0.8], [-0.02, 0.35]], 0.03), from: z, to: z + 0.06, mat: yellow });
  }));
  // Gravel: scooped up, carried, tipped back on the heap.
  const rnd = dice(19);
  m.part('gravel', () => {
    for (let i = 0; i < 26; i++) {
      const u = rnd(), z = (rnd() - 0.5) * 2.4, r = 0.12 + rnd() * 0.12, x = -0.1 - u * 0.8, y = -0.25 + rnd() * 0.5 * (1.1 - u) + 0.12, go = 0.53 + u * -0.02 + rnd() * 0.05, land = go + 0.09;
      const w = K(x, y);
      let p = w, spin = 0;
      if (t > go) { const f = Math.min(1, (t - go) / (land - go)), qg = -tiltOf(go) * D, e = [PIVOT[0] + L * Math.cos((180 - armOf(go)) * D), PIVOT[1] + L * Math.sin((180 - armOf(go)) * D)], g = [e[0] + x * Math.cos(qg) - y * Math.sin(qg), e[1] + x * Math.sin(qg) + y * Math.cos(qg)]; const to = [-4.9 + (rnd() - 0.5) * 1.3, 0.35 + rnd() * 0.4]; p = [g[0] + (to[0] - g[0]) * f, g[1] + (to[1] - g[1]) * f * f]; spin = f * 200; }
      lump(m, [...p, z * (1 - 0.4 * (t > go ? Math.min(1, (t - go) / 0.09) : 0))], r, i, ROCK, tilt * -1 + spin, { loose: true, when: [0.14, land - 0.004] });
    }
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine sits at the back. Oil lifts the arms and bends the loader at its hinge, which is how it steers. */
function inside(m) {
  engine(m, { x: [1.35, 2.8], y: [1.2, 2.12], w: 0.8, n: 6, fan: false });
  gearbox(m, { x: [1.33, 0.55], y: 1.15, r: 0.32, part: 'shafts' });
  shaft(m, [0.5, 1.1, 0], [-1.45, 0.85, 0], 0.06, 'shafts'); shaft(m, [1.0, 0.8, 0], [1.4, 0.8, 0], 0.06, 'shafts');
  for (const x of [-1.6, 1.6]) axle(m, { x, y: 0.8, w: 0.72, r: 0.09, part: 'shafts' });
  pump(m, { x: [0.75, 1.3], y: 1.78, z: 0.3, r: 0.17 });
  hoses(m, 'hoses', [-0.57, 0.57].map(z => [[0.8, 1.7, 0.32], [0.2, 1.5, 0.3], [-0.5, 1.3, z * 0.7], [-1.05, 1.08, z]]), 0.035);
  hoses(m, 'hoses', [[[0.8, 1.86, 0.3], [0.2, 2.0, 0.2], [-0.4, 2.2, 0.05], [-0.68, 2.2, 0.05]]], 0.035);
  m.part('hinge', () => { for (const y of [0.72, 1.32]) { m.ext({ pts: round(rect(-0.62, -0.26, -0.02, 0.26), 0.12), axis: 'y', from: y, to: y + 0.09, bevel: 0.02, mat: M.steel }); } m.rod([-0.32, 0.56, 0], [-0.32, 0.72, 0], 0.13, M.worn, { n: 24, bevel: 0.02 }); m.rod([-0.32, 0.81, 0], [-0.32, 1.32, 0], 0.1, M.worn, { n: 24 }); m.rod([-0.32, 1.41, 0], [-0.32, 1.56, 0], 0.13, M.worn, { n: 24, bevel: 0.02 }); });
}
const armAt = (x, y, z) => { const c = Math.cos((180 - armOf(0.4)) * D), s = Math.sin((180 - armOf(0.4)) * D); return [PIVOT[0] + x * c + y * s, PIVOT[1] + x * s - y * c, z]; };
export const views = {
  whole: { says: 'A wheel loader scoops up a big load and lifts it high.' },
  parts: {
    says: 'The arms lift. The bucket scoops and tips.',
    build: () => without(build(), 'gravel', 'pile'),
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Bucket', hue: 'purple', of: ['bucket'], at: (([x, y]) => [x - 0.4, y + 0.1, 1.43])(armAt(L, 0, 0)), tells: 'It scoops up stones and dirt.' },
      { name: 'Arms', hue: 'orange', of: ['arm'], at: armAt(1.3, -0.1, 0.79), tells: 'They lift the bucket up high.' },
      { name: 'Cab', hue: 'blue', of: ['cab'], at: [0.6, 2.45, 0.8], tells: 'It is where the driver sits.' },
      { name: 'Engine cover', hue: 'amber', of: ['body'], at: [2.3, 2.02, 0.86], tells: 'It keeps the engine clean and dry.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.6, 0.35, 1.3], tells: 'They are big, to roll over bumps.' },
    ],
  },
  inside: {
    says: 'The engine turns all four wheels. The hinge in the middle bends, and that is how the loader steers.',
    build: () => { const m = build(); inside(m); return without(m, 'gravel', 'pile'); },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [2.2, 1.9, 0.36], tells: 'It makes the power.' },
      { name: 'Oil pump', hue: 'purple', of: ['pump'], at: [1.05, 1.82, 0.46], tells: 'It pushes oil to the rams.' },
      { name: 'Hoses', hue: 'cyan', of: ['hoses'], at: [0.2, 1.5, 0.3], tells: 'They carry the oil.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], at: [-1.32, 1.45, 0.6], tells: 'It gets longer and lifts the arms.' },
      { name: 'Hinge', hue: 'pink', of: ['hinge'], at: [-0.32, 0.77, 0.26], tells: 'It bends to steer the loader.' },
      { name: 'Axles', hue: 'orange', of: ['shafts'], at: [1.6, 0.8, 0.78], tells: 'They turn the wheels.' },
    ],
  },
};
