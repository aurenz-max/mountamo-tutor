/** A 2-6-0 steam locomotive with its tender, 15 m long, nose to the left. Metres; the rail top is y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { dice, lump } from '../../kit/parts.mjs';
import { flow, pipe, without } from '../../kit/workings.mjs';

export const view = { from: [-17, 6.2, 19], to: [0.9, 1.75, 0], fov: 35, size: 1400 };
const green = paint('#1d6b3f', 0.7, 0.2), black = paint('#262c37', 0.5, 0.25), red = paint('#b3262b', 0.55, 0.2), brass = { color: '#e0a93a', metal: 1, gloss: 0.85 }, cream = paint('#f0dfb0', 0.5);
const R = 0.68, WHEELS = [-2.7, -1.05, 0.6], CRANK = 0.3, BAR = 2.25, PISTON = -4.95, CY = R, SLEEPERS = 7, PITCH = (2 * Math.PI * R) / SLEEPERS;
const pin = (t) => { const a = 2 * Math.PI * t + 2.5; return [CRANK * Math.cos(a), CRANK * Math.sin(a)]; };
/** Where the rod end slides: the main rod is always as long, so the turning wheel pulls it to and fro. */
const slider = (t) => { const [px, py] = pin(t); return WHEELS[1] + px - Math.sqrt(BAR ** 2 - py ** 2); };

export const motion = { seconds: 3, frames: 12, build };
export function build(t = 0) {
  const m = new Model(); m.time = t;
  track(m, t); wheels(m, t); frame(m); boiler(m); cab(m); tender(m, t); rods(m, t);
  return m;
}

function track(m, t) {
  m.part('track', () => {
    for (let i = 0; i < 28; i++) { const x = -8 + i * PITCH + t * SLEEPERS % 1 * PITCH; m.box({ x: [x, x + 0.24], y: [-0.36, -0.18], z: [-1.3, 1.3], bevel: 0.01, mat: paint('#54483d', 0.1), noShadow: true, loop: SLEEPERS }); }
    for (const z of [-0.75, 0.75]) { m.box({ x: [-8.1, 9.2], y: [-0.18, -0.03], z: [z - 0.05, z + 0.05], mat: paint('#5a3d2b', 0.2) }); m.box({ x: [-8.1, 9.2], y: [-0.03, 0], z: [z - 0.036, z + 0.036], mat: M.chrome }); }
  });
}
/** A spoked wheel: the tyre, and the red centre cut into spokes. */
function wheel(m, x, r, spokes, t, turns) {
  const a0 = 2 * Math.PI * ((t * turns) % 1), gap = 2 * Math.PI / spokes, wedge = (i) => { const a = a0 + (i + 0.5) * gap, w = gap * 0.34, q = (k, b) => [r * k * Math.cos(b), r * k * Math.sin(b)]; return round([q(0.34, a - w * 0.6), q(0.76, a - w), q(0.76, a + w), q(0.34, a + w * 0.6)], r * 0.05, 3); };
  m.move(at(x, r), () => {
    m.ext({ pts: circle(r, 40), from: -0.82, to: -0.69, mat: M.dark });
    m.ext({ pts: circle(r, 48), holes: [circle(r * 0.86, 44)], from: 0.69, to: 0.83, bevel: 0.02, mat: M.worn, convex: false });
    m.ext({ pts: circle(r * 0.86, 44), holes: Array.from({ length: spokes }, (_, i) => wedge(i)), from: 0.71, to: 0.8, bevel: 0.012, mat: red, convex: false, turns });
    m.ext({ pts: circle(r * 0.2, 24), from: 0.8, to: 0.86, bevel: 0.015, mat: red });
  });
}
function wheels(m, t) {
  m.part('wheels', () => {
    for (const x of WHEELS) { m.rod([x, R, -0.69], [x, R, 0.69], 0.09, M.dark); wheel(m, x, R, 12, t, 1); }
    m.rod([-4.75, 0.4, -0.69], [-4.75, 0.4, 0.69], 0.07, M.dark); wheel(m, -4.75, 0.4, 8, t, 2);
  });
}
function rods(m, t) {
  const [px, py] = pin(t), s = slider(t), mid = WHEELS[1] + px;
  m.part('rods', () => {
    for (const x of WHEELS) m.rod([x + px, R + py, 0.83], [x + px, R + py, 1.2], 0.055, M.chrome, { n: 14, bevel: 0.01 });
    m.box({ x: [WHEELS[0] + px - 0.1, WHEELS[2] + px + 0.1], y: [R + py - 0.07, R + py + 0.07], z: [0.9, 0.97], r: 0.06, bevel: 0.012, mat: M.steel });
    const deg = Math.atan2(R + py - CY, mid - s) * 180 / Math.PI;
    m.move(at(s, CY, 0, deg), () => m.box({ x: [-0.09, BAR + 0.1], y: [-0.075, 0.075], z: [1.06, 1.14], r: 0.07, bevel: 0.015, mat: M.chrome }));
    m.box({ x: [s - 0.16, s + 0.16], y: [CY - 0.14, CY + 0.14], z: [1.16, 1.3], bevel: 0.02, r: 0.03, mat: M.steel });
    m.rod([-4.02, CY, 1.12], [s - 0.16, CY, 1.12], 0.045, M.chrome, { n: 14 });
  });
}
function frame(m) {
  m.part('frame', () => {
    m.box({ x: [-5.9, 3.1], y: [0.98, 1.3], z: [-0.6, 0.6], bevel: 0.03, mat: black });
    m.box({ x: [-6.15, -5.9], y: [0.85, 1.36], z: [-1.35, 1.35], bevel: 0.03, mat: red });
    m.box({ x: [-5.9, 1.5], y: [1.42, 1.5], z: [-1.36, 1.36], bevel: 0.02, mat: black });
    m.box({ x: [-5.9, 1.5], y: [1.4, 1.52], z: [1.36, 1.41], bevel: 0.01, mat: red });
    m.rod([-6.99, 0.2, -1.1], [-6.99, 0.2, 1.1], 0.07, black, { n: 12, bevel: 0.01 });
    for (let i = 0; i < 9; i++) { const z = -1.0 + i * 0.25; m.rod([-6.94, 0.27, z], [-6.2, 1.0, z * 0.9], 0.055, red, { n: 10 }); }
  });
  m.part('cylinder', () => { for (const s of [-1, 1]) { m.rod([-5.55, CY, s * 1.12], [-4.05, CY, s * 1.12], 0.29, green, { n: 36, bevel: 0.03 }); for (const x of [-5.64, -4.05]) m.rod([x, CY, s * 1.12], [x + 0.08, CY, s * 1.12], 0.32, brass, { n: 36, bevel: 0.02 }); m.box({ x: [-5.4, -4.2], y: [1.0, 1.38], z: s > 0 ? [0.86, 1.34] : [-1.34, -0.86], bevel: 0.03, r: 0.05, mat: green }); } });
}
const Y = 2.33, RB = 0.78;
function boiler(m) {
  m.part('boiler', () => {
    const bands = [-3.7, -2.35, -1.0, 0.35], ends = [-4.5, ...bands.map(x => x + 0.09)], to = [...bands, 1.45];
    ends.forEach((x, i) => m.rod([x, Y, 0], [to[i], Y, 0], RB, green, { n: 60 }));
    for (const x of bands) m.rod([x, Y, 0], [x + 0.09, Y, 0], RB + 0.02, brass, { n: 60 });
    m.rod([-4.2, Y + 0.32, 0.86], [1.45, Y + 0.32, 0.86], 0.028, M.chrome, { n: 10 });
  });
  m.part('smokebox', () => {
    m.rod([-5.75, Y, 0], [-4.5, Y, 0], RB + 0.04, black, { n: 60, bevel: 0.05 });
    m.rod([-5.84, Y, 0], [-5.75, Y, 0], 0.6, black, { n: 48, bevel: 0.04 });
    m.rod([-5.9, Y, 0], [-5.84, Y, 0], 0.09, brass, { n: 20, bevel: 0.02 });
    m.box({ x: [-5.5, -4.7], y: [1.5, 1.62], z: [-0.5, 0.5], mat: black });
  });
  const up = (x, line, mat, more) => m.move(at(x, 0), () => m.lathe({ line, mat, n: 40, ...more }));
  m.part('chimney', () => up(-5.15, [[0.36, 3.12], [0.25, 3.26], [0.23, 3.85], [0.3, 4.02], [0.36, 4.08], [0.36, 4.18], [0.24, 4.18]], black));
  m.part('domes', () => { up(-2.95, [[0.42, 3.04], [0.35, 3.16], [0.34, 3.42], [0.27, 3.58], [0.13, 3.67], [0, 3.69]], brass); up(-0.7, [[0.36, 3.04], [0.3, 3.15], [0.29, 3.32], [0.22, 3.45], [0.1, 3.51], [0, 3.52]], brass); });
  m.part('bell', () => { for (const z of [-0.2, 0.2]) m.rod([-3.98, 3.1, z], [-3.98, 3.5, z], 0.028, M.dark, { n: 10 }); m.rod([-3.98, 3.5, -0.23], [-3.98, 3.5, 0.23], 0.03, M.dark, { n: 10 }); up(-3.98, [[0.17, 3.17], [0.13, 3.24], [0.11, 3.38], [0.05, 3.46], [0, 3.47]], brass); });
  m.part('light', () => { m.box({ x: [-5.72, -5.45], y: [3.14, 3.5], z: [-0.17, 0.17], bevel: 0.02, mat: black }); m.rod([-5.8, 3.32, 0], [-5.72, 3.32, 0], 0.16, brass, { bevel: 0.015 }); m.rod([-5.82, 3.32, 0], [-5.8, 3.32, 0], 0.12, M.lamp); });
}
function cab(m) {
  const w = 1.36;
  m.part('cab', () => {
    m.box({ x: [1.5, 1.6], y: [1.42, 3.62], z: [-w, w], bevel: 0.02, mat: green });
    m.box({ x: [1.5, 3.1], y: [1.3, 1.42], z: [-w, w], bevel: 0.02, mat: black });
    for (const s of [-1, 1]) m.ext({ pts: [[1.6, 1.42], [3.05, 1.42], [3.05, 2.45], [2.75, 2.6], [2.75, 3.62], [1.6, 3.62]], holes: [round(rect(1.85, 2.62, 2.55, 3.35), 0.1)], from: s > 0 ? w - 0.07 : -w, to: s > 0 ? w : -w + 0.07, bevel: 0.015, mat: green, convex: false });
    m.paint({ p: round(rect(1.75, 1.58, 2.92, 2.36), 0.08).map(q => [...q, w]), n: [0, 0, 1], mat: cream, width: 0.035 });
    m.ext({ pts: [[-1.52, 3.62], [1.52, 3.62], [1.45, 3.74], [0.8, 3.93], [0, 4.0], [-0.8, 3.93], [-1.45, 3.74]], axis: 'x', from: 1.35, to: 3.35, bevel: 0.03, mat: black });
  });
}
function tender(m, t) {
  m.part('wheels', () => { for (const x of [4.5, 6.0, 7.5]) { m.rod([x, 0.45, -0.69], [x, 0.45, 0.69], 0.07, M.dark); wheel(m, x, 0.45, 8, t, 2); } });
  m.part('tender', () => {
    m.box({ x: [3.1, 3.7], y: [1.0, 1.16], z: [-0.12, 0.12], mat: M.steel });
    m.box({ x: [3.7, 8.3], y: [0.98, 1.26], z: [-1.3, 1.3], bevel: 0.03, mat: black });
    m.box({ x: [3.75, 8.25], y: [1.26, 2.6], z: [-1.3, 1.3], bevel: 0.03, mat: green, tag: 'tender' });
    m.paint({ p: round(rect(3.95, 1.42, 8.05, 2.42), 0.1).map(q => [...q, 1.3]), n: [0, 0, 1], mat: cream, width: 0.04 });
    m.box({ x: [3.7, 8.3], y: [2.6, 2.7], z: [1.2, 1.36], bevel: 0.02, mat: green }); m.box({ x: [3.7, 8.3], y: [2.6, 2.7], z: [-1.36, -1.2], bevel: 0.02, mat: green });
  });
  m.part('coal', () => {
    const rnd = dice(7), coal = [paint('#23262e', 0.4), paint('#171a21', 0.5), paint('#30343e', 0.4)];
    m.ext({ pts: round([[-1.15, 2.6], [1.15, 2.6], [0.65, 3.05], [-0.65, 3.05]], 0.2), axis: 'x', from: 3.95, to: 8.05, bevel: 0.25, mat: coal[1], crease: 50, tag: 'heap' });
    for (let i = 0; i < 46; i++) { const z = (rnd() - 0.4) * 2, r = 0.12 + rnd() * 0.12; lump(m, [4.2 + rnd() * 3.6, 3.06 - Math.max(0, Math.abs(z) - 0.55) * 0.7, Math.min(1.02, z)], r, i, coal, 0, { noShadow: true, over: 'heap' }); }
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The fire boils the water, the steam goes down a pipe to the cylinder, and there it pushes the piston. */
function inside(m, t) {
  const cut = (lo, hi, n = 16) => { const p = []; for (let i = 0; i <= n; i++) { const a = lo + (hi - lo) * i / n; p.push([0.7 * Math.cos(a), Y + 0.7 * Math.sin(a)]); } return p; };
  m.part('water', () => m.ext({ pts: cut(-Math.PI - 0.25, 0.25, 30), axis: 'x', from: -4.4, to: -0.05, bevel: 0.03, mat: M.steel, tag: 'water' }));
  m.part('steam', () => m.ext({ pts: cut(0.32, Math.PI - 0.32), axis: 'x', from: -4.4, to: 1.3, bevel: 0.03, mat: M.white, tag: 'steam' }));
  // The pipe is drawn on the near side, outside the water, so that it shows.
  pipe(m, 'steam', [[-4.62, Y + 0.45, 0.45], [-4.62, Y + 0.1, 0.95], [-4.75, 1.45, 1.0], [-4.75, 1.0, 1.1]], 0.085, M.white);
  flow(m, 'steam', [[-4.62, Y + 0.45, 0.55], [-4.62, Y + 0.1, 1.05], [-4.75, 1.45, 1.1], [-4.75, 1.0, 1.2]], { t, loop: 6, gap: 0.3, r: 0.07, over: ['steam'] });
  // Bubbles going up in the boiling water, along its near side.
  for (const x of [-3.9, -3.1, -2.2, -1.4, -0.5]) flow(m, 'water', [1.78, 2.0, 2.25, 2.5].map((y, i) => [x + 0.05 * (i % 2), y, Math.sqrt(0.49 - (y - Y) ** 2) + 0.03]), { t, loop: 3, gap: 0.24, r: 0.045, over: ['water'] });
  m.part('fire', () => {
    m.box({ x: [0.05, 1.32], y: [1.56, 1.7], z: [-0.6, 0.6], bevel: 0.02, mat: M.dark });
    for (const [x, h, z] of [[0.28, 0.62, -0.2], [0.72, 0.68, -0.25], [1.1, 0.55, -0.2], [0.25, 0.5, 0.25], [0.62, 0.72, 0.3], [1.02, 0.56, 0.25]].map(([x, h, z], i) => [x, t === undefined ? h : h * (1 + 0.16 * Math.sin(2 * Math.PI * (((t * 4) % 1) + i * 0.37))), z])) m.move(at(x, 1.7, z), () => m.lathe({ line: [[0.12, 0], [0.19, h * 0.2], [0.16, h * 0.45], [0.08, h * 0.75], [0, h]], mat: M.lamp, n: 20, loop: t === undefined ? undefined : 4 }));
  });
  m.part('piston', () => { const x = PISTON + slider(t ?? 0) - slider(0); m.rod([x, CY, 1.12], [x + 0.2, CY, 1.12], 0.27, M.steel, { n: 32, bevel: 0.02 }); m.rod([x + 0.2, CY, 1.12], [-4.02, CY, 1.12], 0.05, M.chrome, { n: 14 }); });
}
export const views = {
  whole: { says: 'A steam locomotive is a train engine from long ago. It runs on fire and water.' },
  parts: {
    says: 'The long round boiler holds hot water. The driver and the coal are at the back.',
    build: () => without(build(), 'track'),
    shows: [
      { name: 'Chimney', hue: 'pink', of: ['chimney'], at: [-5.15, 3.8, 0.23], tells: 'It lets out smoke and steam.' },
      { name: 'Boiler', hue: 'blue', of: ['boiler', 'smokebox', 'domes'], at: [-1.6, 2.4, 0.78], tells: 'It is full of hot water.' },
      { name: 'Cab', hue: 'purple', of: ['cab'], at: [2.2, 2.0, 1.36], tells: 'It is where the driver stands.' },
      { name: 'Coal', hue: 'amber', of: ['coal'], at: [6.1, 3.1, 0.4], tells: 'It is the fuel for the fire.' },
      { name: 'Rods', hue: 'orange', of: ['rods', 'cylinder'], at: [-0.4, R + pin(0)[1], 0.97], tells: 'They push the wheels round.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [6.0, 0.08, 0.83], tells: 'They roll along the rails.' },
    ],
  },
  inside: {
    says: 'The fire boils the water, and that makes steam. The steam pushes a piston, and the piston turns the wheels.',
    build: () => { const m = build(); inside(m); return without(m, 'track'); },
    motion: { seconds: 3, frames: 24, build: (t) => { const m = build(t); inside(m, t); return without(m, 'track'); } },
    shows: [
      { name: 'Coal', hue: 'amber', of: ['coal'], at: [6.1, 3.1, 0.4], tells: 'It burns to feed the fire.' },
      { name: 'Fire', hue: 'orange', of: ['fire'], at: [0.65, 2.0, 0.45], tells: 'It makes the water very hot.' },
      { name: 'Water', hue: 'blue', of: ['water'], at: [-2.3, 2.1, 0.7], tells: 'It gets so hot it boils.' },
      { name: 'Steam', hue: 'cyan', of: ['steam'], at: [-1.8, 2.95, 0.3], tells: 'It pushes very hard on the piston.' },
      { name: 'Piston', hue: 'pink', of: ['piston'], at: [-4.85, 0.7, 1.39], tells: 'It slides and pushes the rods.' },
      { name: 'Rods', hue: 'purple', of: ['rods'], at: [-0.4, R + pin(0)[1], 0.97], tells: 'They turn the wheels.' },
    ],
  },
};
