/** A 20-ton crawler bulldozer pushing earth: its tracks run and its blade lifts. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { EARTH, glassDark, heap, line, pin, ram, through, trackShoes, vents } from '../../kit/parts.mjs';
import { vertsOf } from '../../kit/solids.mjs';
import { axle, engine, gear, gearbox, hoses, pump, shaft, without } from '../../kit/workings.mjs';

export const view = { from: [-9.5, 4.3, 12.5], to: [-0.5, 1.35, 0], fov: 30, size: 1000 };
const D = Math.PI / 180, yellow = M.digger;
const liftOf = (t) => through(t, [[0.1, 0], [0.4, 15], [0.55, 15], [0.85, 0]]);
export const motion = { seconds: 8, frames: 40, build };

export function build(t = 0) {
  const m = new Model(), lift = liftOf(t);
  m.time = t;
  for (const z of [-0.98, 0.98]) track(m, z, t);
  body(m);
  cab(m);
  blade(m, lift, t);
  return m;
}

function track(m, zc, t) {
  const half = 1.3, yc = 0.5, r = 0.42, z0 = zc - 0.17, z1 = zc + 0.17, loop = 40;
  trackShoes(m, { half, r, yc, zc, w: 0.28, count: 38, loop, travel: (t * loop) % 1 });
  m.part('undercarriage', () => {
    m.ext({ pts: round([[-1.05, 0.3], [1.0, 0.3], [1.05, 0.5], [0.9, 0.7], [-0.9, 0.7], [-1.05, 0.52]], 0.05), from: z0, to: z1, bevel: 0.03, mat: yellow, over: 'roller' });
    for (let i = 0; i < 6; i++) m.move(at(-0.95 + i * 0.38, 0.22), () => m.ext({ pts: circle(0.11, 24), from: z0, to: z1 - 0.03, bevel: 0.02, mat: M.dark, tag: 'roller' }));
    for (const x of [-half, half]) m.move(at(x, yc), () => {
      m.ext({ pts: circle(0.37, 40), from: z0 + 0.05, to: z1, bevel: 0.03, mat: M.dark });
      m.ext({ pts: circle(0.26, 36), from: z1, to: z1 + 0.03, bevel: 0.012, mat: x > 0 ? yellow : M.frame });
      m.ext({ pts: circle(0.1, 24), from: z1 + 0.03, to: z1 + 0.09, bevel: 0.02, mat: M.worn });
      if (x > 0) for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI - (((t * loop) % 1) * 45) * D * -1; m.ext({ pts: circle(0.024, 6, 0.19 * Math.cos(a), 0.19 * Math.sin(a)), from: z1 + 0.03, to: z1 + 0.05, mat: M.steel, loop }); }
    });
  });
}

function body(m) {
  m.part('body', () => {
    m.box({ x: [-1.5, 1.75], y: [0.62, 1.05], z: [-0.62, 0.62], bevel: 0.04, mat: M.frame });
    m.ext({ pts: round([[-1.75, 0.95], [-0.05, 0.95], [-0.05, 1.98], [-1.65, 1.86], [-1.75, 1.76]], [0.04, 0, 0, 0.1, 0.06]), from: -0.55, to: 0.55, bevel: 0.05, mat: yellow });
    line(m, [[-0.95, 1.0], [-0.95, 1.86]], 0.55); vents(m, -1.55, 1.2, -1.08, 1.72, 0.55, 7); vents(m, -0.82, 1.45, -0.25, 1.78, 0.55, 4);
    m.box({ x: [-1.8, -1.75], y: [1.0, 1.76], z: [-0.46, 0.46], bevel: 0.02, mat: M.black });
    for (let i = 0; i < 7; i++) m.box({ x: [-1.83, -1.8], y: [1.05 + i * 0.1, 1.1 + i * 0.1], z: [-0.42, 0.42], bevel: 0.006, mat: M.graphite });
    m.rod([-0.9, 1.86, 0.2], [-0.9, 2.75, 0.2], 0.065, M.dark, { n: 24 }); m.rod([-0.9, 1.95, 0.2], [-0.9, 2.4, 0.2], 0.1, M.dark, { n: 24, bevel: 0.02 });
    m.rod([-0.5, 1.9, -0.25], [-0.5, 2.3, -0.25], 0.1, M.black, { n: 24, bevel: 0.03 });
    m.box({ x: [-0.05, 1.95], y: [1.05, 1.42], z: [-1.2, 1.2], bevel: 0.05, r: 0.05, mat: yellow });
    m.box({ x: [1.3, 2.0], y: [1.42, 2.05], z: [-0.95, 0.95], bevel: 0.08, r: 0.06, mat: yellow });
    vents(m, 1.42, 1.55, 1.88, 1.9, 0.95, 4);
  });
  // The ripper behind.
  m.part('ripper', () => {
    m.box({ x: [1.75, 2.5], y: [0.75, 0.98], z: [-0.55, 0.55], bevel: 0.03, mat: M.graphite });
    for (const z of [-0.45, 0.0, 0.45]) m.ext({ pts: round([[2.3, 1.15], [2.52, 1.15], [2.56, 0.55], [2.32, 0.1], [2.26, 0.14], [2.38, 0.6]], 0.04), from: z - 0.05, to: z + 0.05, bevel: 0.015, mat: M.worn });
  });
}

function cab(m) {
  const w = 0.78, y0 = 1.42, y1 = 2.92;
  m.part('cab', () => {
    m.ext({ pts: round([[-0.02, y0], [1.28, y0], [1.28, y1], [0.22, y1], [-0.02, 2.0]], [0, 0, 0.08, 0.1, 0.08]), from: -w, to: w, bevel: 0.04, mat: M.black, tag: 'cab' });
    for (const q of [[[0.08, 1.62], [0.62, 1.62], [0.62, 2.78], [0.3, 2.78], [0.08, 2.05]], [[0.7, 1.62], [1.18, 1.62], [1.18, 2.78], [0.7, 2.78]]]) m.ext({ pts: round(q, 0.06), from: w, to: w + 0.008, mat: glassDark, on: 'cab' });
    m.move(at(-0.02, 2.0, 0, Math.atan2(0.92, 0.24) / D - 90), () => m.ext({ pts: round(rect(-0.66, 0.02, 0.66, 0.82), 0.07), axis: 'x', from: -0.012, to: -0.003, mat: glassDark, on: 'cab' }));
    m.ext({ pts: round(rect(-0.66, 1.5, 0.66, 1.95), 0.06), axis: 'x', from: -0.03, to: -0.022, mat: glassDark, on: 'cab' });
    m.ext({ pts: round(rect(-0.1, -0.95, 1.5, 0.95), 0.12), axis: 'y', from: y1, to: y1 + 0.1, bevel: 0.03, mat: yellow });
    for (const z of [-0.7, 0.7]) { m.box({ x: [-0.12, -0.02], y: [y1 + 0.1, y1 + 0.22], z: [z - 0.1, z + 0.1], bevel: 0.02, mat: M.black }); m.box({ x: [-0.13, -0.12], y: [y1 + 0.12, y1 + 0.2], z: [z - 0.08, z + 0.08], mat: M.lamp }); }
    m.rod([1.2, y1 + 0.1, 0.5], [1.2, y1 + 0.26, 0.5], 0.06, M.amber, { bevel: 0.02 });
    m.rod([0.66, 1.65, w + 0.03], [0.66, 2.2, w + 0.03], 0.014, M.steel, { n: 8 });
  });
}

function blade(m, lift, t) {
  const hinge = [0.55, 0.52], c = Math.cos(-lift * D), s = Math.sin(-lift * D), W = 1.75;
  const at2 = (x, y) => [hinge[0] + (x - hinge[0]) * c - (y - hinge[1]) * s, hinge[1] + (x - hinge[0]) * s + (y - hinge[1]) * c];
  m.part('blade', () => {
    for (const z of [-0.42, 0.42]) ram(m, [-1.55, 1.62], at2(-2.28, 0.95), z, 0.065, 0.62, M.graphite);
    m.move(at(...hinge, 0, -lift).multiply(at(-hinge[0], -hinge[1])), () => {
      for (const z of [-1.5, 1.36]) { m.ext({ pts: round([[-2.35, 0.24], [0.7, 0.4], [0.7, 0.64], [-2.35, 0.52]], 0.05), from: z, to: z + 0.14, bevel: 0.025, mat: yellow }); }
      pin(m, 0.55, 0.52, 0.09, 1.5);
      for (const z of [-0.5, 0.36]) m.ext({ pts: round([[-2.4, 0.75], [-2.2, 0.85], [-2.2, 1.05], [-2.4, 1.15]], 0.05), from: z, to: z + 0.12, bevel: 0.015, mat: yellow });
      const curve = Array.from({ length: 11 }, (_, i) => { const u = i / 10; return [-2.62 + 0.24 * Math.sin(u * Math.PI) - 0.05 * u, 0.06 + u * 1.3]; }), back = curve.map(([x, y]) => [x + 0.09, y]).reverse();
      m.ext({ pts: [...curve, ...back], from: -W, to: W, bevel: 0.01, mat: yellow, convex: false, crease: 40 });
      m.box({ x: [-2.72, -2.6], y: [0.02, 0.18], z: [-W, W], bevel: 0.015, mat: M.worn });
      for (const z of [-W - 0.05, W]) m.ext({ pts: round([[-2.76, 0.02], [-2.3, 0.02], [-2.3, 0.9], [-2.5, 1.4], [-2.72, 1.4]], 0.05), from: z, to: z + 0.05, bevel: 0.012, mat: yellow });
      m.box({ x: [-2.6, -2.35], y: [1.28, 1.36], z: [-W, W], bevel: 0.02, mat: yellow });
    });
  });
  m.part('earth', () => heap(m, { x: -3.55, rx: 0.9, rz: 1.65, h: 0.9, mats: EARTH, count: 110, size: 0.15 }));
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine turns the gears, and they turn the toothed wheels at the back that pull the tracks round. A pump feeds the blade's rams. */
function inside(m) {
  engine(m, { x: [-1.45, -0.35], y: [0.98, 1.78], w: 0.62, n: 6 });
  gearbox(m, { x: [-0.33, 0.45], y: 1.22, r: 0.3 });
  shaft(m, [0.5, 1.2, 0], [1.22, 0.6, 0], 0.06, 'gears');
  axle(m, { x: 1.3, y: 0.5, w: 1.0, r: 0.08, part: 'drive' });
  for (const z of [[-1.12, -1.02], [1.06, 1.18]]) gear(m, { x: 1.3, y: 0.5, r: 0.37, teeth: 17, z, part: 'drive', arms: 5 });
  pump(m, { x: [-0.3, 0.1], y: 1.72, z: 0.3, r: 0.13 });
  for (const s of [-1, 1]) hoses(m, 'pump', [[[-0.3, 1.78, 0.3], [-0.6, 1.9, s * 0.42], [-1.2, 1.86, s * 0.46], [-1.6, 1.74, s * 0.42]]], 0.03);
}
const pushes = (s) => s.part === 'blade' && !s.ram && Math.max(...vertsOf(s).map(p => p[0])) > 0;
export const views = {
  whole: { says: 'A bulldozer pushes dirt with a big, wide blade.' },
  parts: {
    says: 'The tracks push it forward. The blade shoves the dirt.',
    build: () => without(build(), 'earth'),
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Push arms', hue: 'orange', of: [pushes], at: [-0.9, 0.47, 1.5], tells: 'They hold the blade out in front.' },
      { name: 'Blade', hue: 'purple', of: ['blade'], at: [-2.62, 0.75, 1.0], tells: 'It pushes the dirt along.' },
      { name: 'Tracks', hue: 'cyan', of: ['tracks', 'undercarriage'], at: [0.6, 0.12, 1.26], tells: 'They grip the ground and do not slip.' },
      { name: 'Cab', hue: 'blue', of: ['cab'], at: [0.65, 2.2, 0.8], tells: 'It is where the driver sits.' },
      { name: 'Engine cover', hue: 'amber', of: ['body'], at: [-1.3, 1.45, 0.56], put: [16, 14], tells: 'It keeps the engine clean and dry.' },
      { name: 'Ripper', hue: 'pink', of: ['ripper'], at: [2.45, 0.95, 0.52], tells: 'It breaks up hard ground.' },
    ],
  },
  inside: {
    says: 'The engine turns the gears. The gears turn a toothed wheel, and it pulls the track round.',
    build: () => { const m = build(); inside(m); return without(m, 'earth'); },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-0.95, 1.7, 0.3], tells: 'It makes the power.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [0.1, 1.24, 0.24], tells: 'They carry the power to the back.' },
      { name: 'Toothed wheel', hue: 'cyan', of: ['drive'], at: [1.3, 0.75, 1.18], put: [96, 92], tells: 'It pulls the track round and round.' },
      { name: 'Oil pump', hue: 'pink', of: ['pump'], at: [-0.1, 1.76, 0.4], tells: 'It pushes oil to the rams.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], at: [-1.75, 1.42, 0.45], tells: 'It gets longer and moves the blade.' },
    ],
  },
};
