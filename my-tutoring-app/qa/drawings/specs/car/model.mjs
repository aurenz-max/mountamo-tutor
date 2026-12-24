/** A family car, driving. Metres; it faces left. The taxi is the same car in yellow, with its sign and checks. */
import * as THREE from 'three';
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark, line } from '../../kit/parts.mjs';
import { axle, engine, gearbox, pipe, steering, tank } from '../../kit/workings.mjs';

/** A smooth line through these points. */
const flow = (pts, n = 22) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map(p => [p.x, p.y]);

export const view = { from: [-7.2, 2.7, 8.6], to: [0.02, 0.7, 0], fov: 30, size: 1000 };
const trim = paint('#141a26', 0.5), D = Math.PI / 180;
const W = 0.9, C = 0.77, FX = -1.36, RX = 1.32, R = 0.335; // W, C: half the width of the body and of the cabin
const SPIN = 5; // spokes passing, so many times five in one round of the movement
export const motion = { seconds: 6, frames: 24, build };

const arch = (cx, r, lo, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [cx + r * Math.cos(a), Math.max(lo, R + r * Math.sin(a))]; });

export function build(t = 0) { return car(t, paint('#1c62d6', 0.92, 0)); }

export function car(t, coat, dress = () => {}) {
  const m = new Model();
  m.time = t;
  m.part('wheels', () => { for (const x of [FX, RX]) { m.ext({ pts: circle(R, 40, x, R), from: -0.88, to: -0.66, bevel: 0.05, mat: M.rubber, crease: 60 }); wheel(m, x, t); } });
  body(m, coat); cabin(m, coat); face(m); dress(m);
  return m;
}

function wheel(m, x, t) {
  const z = 0.89, turn = ((t * SPIN * 5) % 1) * 72;
  m.move(at(x, R), () => {
    m.ext({ pts: circle(R, 48), from: z - 0.22, to: z, bevel: 0.05, mat: M.rubber, crease: 60, tag: `tyre${x}`, over: 'body' });
    m.ext({ pts: circle(0.235, 44), holes: [circle(0.2, 40).reverse()], from: z, to: z + 0.018, bevel: 0.01, mat: M.chrome, on: `tyre${x}` });
    m.ext({ pts: circle(0.2, 40), from: z, to: z + 0.004, mat: trim, on: `tyre${x}` });
    // Five spokes. Each goes on to the next one's place, and the round starts again.
    for (let i = 0; i < 5; i++) m.move(at(0, 0, 0, i * 72 + turn), () => m.ext({ pts: [[0.03, -0.034], [0.205, -0.02], [0.205, 0.02], [0.03, 0.034]], from: z + 0.004, to: z + 0.018, bevel: 0.006, mat: M.chrome, loop: SPIN * 5, on: `tyre${x}` }));
    m.ext({ pts: circle(0.055, 28), from: z + 0.018, to: z + 0.032, bevel: 0.01, mat: M.chrome, on: `tyre${x}` });
  });
}

function body(m, coat) {
  m.part('body', () => {
    const top = [[2.12, 0.24], ...flow([[2.17, 0.4], [2.2, 0.66], [2.12, 0.92], [1.7, 1.0], [0.6, 0.99], [-0.85, 0.94], [-1.5, 0.86], [-2.0, 0.71], [-2.15, 0.55], [-2.16, 0.36]], 30), [-2.12, 0.24]];
    m.ext({ pts: [...arch(FX, 0.4, 0.24), ...arch(RX, 0.4, 0.24), ...top], from: -W, to: W, bevel: 0.09, mat: coat, crease: 50, tag: 'body' });
    // Door seams, handles and the dark sill.
    line(m, [[-0.86, 0.9], [-0.9, 0.46], [-0.8, 0.375], [0.2, 0.375], [0.2, 0.93]], W, 0.018); line(m, [[0.2, 0.375], [0.84, 0.375], [1.0, 0.72], [1.14, 0.94]], W, 0.018);
    for (const x of [FX, RX]) m.ext({ pts: arch(x, 0.395, 0.27), from: W - 0.36, to: W - 0.28, mat: paint('#10151f', 0.1), on: 'body' });
    for (const x of [-0.02, 0.76]) m.box({ x: [x - 0.09, x + 0.09], y: [0.76, 0.79], z: [W, W + 0.022], bevel: 0.007, mat: M.chrome, on: 'body' });
  });
}

function cabin(m, coat) {
  m.part('cabin', () => {
    const roof = [[-0.98, 0.88], [1.78, 0.9], ...flow([[1.3, 1.26], [0.98, 1.42], [0.4, 1.485], [-0.02, 1.48], [-0.24, 1.43]], 16)];
    m.ext({ pts: roof, from: -C, to: C, bevel: 0.12, mat: coat, crease: 50, tag: 'cabin', over: 'body' });
    // Side windows, front and back, with a dark post between them.
    const glass = (pts, r) => { m.ext({ pts: round(pts, r), from: C, to: C + 0.012, bevel: 0.004, mat: glassDark, on: 'cabin' }); };
    m.ext({ pts: round([[-0.74, 0.97], [1.42, 0.99], [1.02, 1.34], [-0.17, 1.37]], [0.03, 0.05, 0.12, 0.14]), from: C, to: C + 0.006, mat: trim, on: 'cabin' });
    glass([[-0.67, 0.99], [0.18, 1.0], [0.18, 1.335], [-0.16, 1.34]], [0.02, 0.02, 0.02, 0.12]);
    glass([[0.25, 1.0], [0.98, 1.01], [0.98, 1.31], [0.25, 1.335]], [0.02, 0.02, 0.04, 0.02]);
    // The windshield on its slant.
    const a = [-0.98, 0.88], b = [-0.24, 1.43], long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.move(at(a[0], a[1], 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D - 90), () => {
      m.ext({ pts: round([[-0.68, 0.1], [0.68, 0.1], [0.62, long - 0.13], [-0.62, long - 0.13]], 0.06), axis: 'x', from: -0.012, to: 0, mat: trim, on: 'cabin' });
      m.ext({ pts: round([[-0.64, 0.14], [0.64, 0.14], [0.585, long - 0.17], [-0.585, long - 0.17]], 0.05), axis: 'x', from: -0.018, to: -0.013, mat: glassDark, on: 'cabin' });
    });
  });
  m.part('mirrors', () => { for (const s of [-1, 1]) m.box({ x: [-0.72, -0.58], y: [0.95, 1.08], z: s > 0 ? [0.84, 1.04] : [-1.04, -0.84], bevel: 0.04, r: 0.03, mat: coat }); });
}

function face(m) {
  m.part('front', () => {
    m.ext({ pts: round(rect(-0.5, 0.3, 0.5, 0.46), 0.06), axis: 'x', from: -2.175, to: -2.14, bevel: 0.01, mat: trim, on: 'body' });
    m.ext({ pts: round(rect(-0.26, 0.5, 0.26, 0.58), 0.03), axis: 'x', from: -2.165, to: -2.13, bevel: 0.008, mat: trim, on: 'body' });
    m.box({ x: [-2.185, -2.17], y: [0.34, 0.43], z: [-0.22, 0.22], mat: M.white, on: 'body' });
    for (const s of [-1, 1]) { m.ext({ pts: round([[s * 0.42, 0.52], [s * 0.76, 0.54], [s * 0.76, 0.68], [s * 0.46, 0.62]].slice()[s > 0 ? 'slice' : 'reverse'](), 0.03), axis: 'x', from: -2.16, to: -2.06, bevel: 0.01, mat: M.chrome, on: 'body' }); m.rod([-2.16, 0.6, s * 0.66], [-2.172, 0.6, s * 0.66], 0.045, M.lamp, { n: 24, on: 'body' }); }
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine lies across the car, in front, and turns the front wheels. The tank is under the back seat. The taxi has the same inside. */
export function inside(m) {
  m.move(at(-1.5, 0, 0).multiply(turnY(-90)), () => { engine(m, { x: [-0.42, 0.2], y: [0.44, 0.86], w: 0.36, n: 4, fan: false }); gearbox(m, { x: [0.21, 0.6], y: 0.6, r: 0.17 }); });
  axle(m, { x: FX, y: R, w: 0.68, r: 0.035 });
  tank(m, { x: [0.45, 1.0], y: [0.3, 0.52], z: [-0.5, 0.5], part: 'fuel' });
  pipe(m, 'fuel', [[0.45, 0.4, 0.3], [-0.9, 0.32, 0.3], [-1.28, 0.52, 0.12]], 0.016);
  steering(m, { at: [-0.5, 0.95, 0.38], foot: [-1.3, 0.4, 0.38], r: 0.17 });
}
export const carParts = [
  { name: 'Cabin', hue: 'purple', of: ['cabin'], at: [0.6, 1.44, 0.68], tells: 'It is where people sit.' },
  { name: 'Body', hue: 'blue', of: ['body'], at: [-0.35, 0.62, 0.9], tells: 'It is the strong metal outside.' },
  { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.32, 0.09, 0.89], tells: 'They roll the car along.' },
  { name: 'Lights', hue: 'amber', of: ['front'], at: [-2.13, 0.61, 0.62], tells: 'They shine on the road at night.' },
  { name: 'Mirror', hue: 'pink', of: ['mirrors'], at: [-0.72, 1.02, 0.96], put: [36, -2], tells: 'It shows what is behind.' },
];
export const carInside = {
  says: 'The engine burns fuel and turns the front wheels. The steering wheel points them left or right.',
  shows: [
    { name: 'Engine', hue: 'amber', of: ['engine'], at: [-1.62, 0.82, 0.0], tells: 'It burns fuel to make power.' },
    { name: 'Gears', hue: 'purple', of: ['gears'], at: [-1.58, 0.66, 0.4], tells: 'They change how fast it goes.' },
    { name: 'Axle', hue: 'cyan', of: ['axle'], at: [-1.36, 0.335, 0.71], put: [34, 104], tells: 'It turns the front wheels.' },
    { name: 'Steering wheel', hue: 'blue', of: ['steering'], at: [-0.48, 1.08, 0.38], put: [44, -3], tells: 'It points the car left or right.' },
    { name: 'Fuel tank', hue: 'orange', of: ['fuel'], at: [0.75, 0.46, 0.51], tells: 'It holds the fuel for the engine.' },
  ],
};
export const views = {
  topics: ['car', 'automobile'],
  whole: { says: 'A car takes people where they want to go.' },
  parts: { says: 'The cabin holds the people. The wheels roll. The lights show the way.', shows: carParts },
  inside: { ...carInside, build: () => { const m = build(); inside(m); return m; } },
};
