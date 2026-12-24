/** A passenger jet in the air. Its wheels fold up after take-off and come down to land. Metres; it faces left. */
import { Model, at, circle, cross, mean, turnX, unit } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';
import { seat } from '../../kit/workings.mjs';

export const view = { from: [-54, 19, 62], to: [0.8, 1.2, 0], fov: 27, size: 1000 };
export const ground = false;
const white = paint('#e8edf4', 0.8), blue = paint('#1c5fd6', 0.8), grey = paint('#b9c3d1', 0.6), D = Math.PI / 180;
const R = 2, SPIN = 24;
const fold = (t) => through(t, [[0.1, 0], [0.4, 1], [0.62, 1], [0.92, 0]]); // 0: the wheels are down
export const motion = { seconds: 9, frames: 54, build };

// The body from nose to tail: x, height of the middle, half height, half width.
const BODY = smooth([[-18.6, -0.5, 0.02, 0.02], [-18.2, -0.44, 0.55, 0.55], [-17, -0.25, 1.15, 1.15], [-15, -0.03, 1.75, 1.72], [-12.5, 0, R, R], [-5, 0, R, R], [4, 0, R, R], [8, 0.05, 1.96, 1.96], [12, 0.45, 1.58, 1.5], [16, 0.98, 0.95, 0.85], [18.6, 1.32, 0.42, 0.36], [19.2, 1.4, 0.2, 0.16]], 44);
const bodyAt = (x) => { const i = Math.max(1, BODY.findIndex(b => b[0] >= x)), a = BODY[i - 1], b = BODY[i], u = (x - a[0]) / (b[0] - a[0]); return a.map((v, k) => v + (b[k] - v) * u); };
/** A spot on the body: `deg` up from level on the near side. */
const skin = (x, deg, out = 0.01) => { const [, c, h, w] = bodyAt(x); return [x, c + (h + out) * Math.sin(deg * D), (w + out) * Math.cos(deg * D)]; };

export function build(t = 0) {
  const m = new Model(), up = fold(t);
  m.time = t;
  wing(m, -1); engine(m, -1, t); legs(m, up);
  fuselage(m); tail(m);
  wing(m, 1); engine(m, 1, t);
  return m;
}

function fuselage(m) {
  m.part('body', () => {
    mesh(m, BODY.map(([x, c, h, w]) => Array.from({ length: 48 }, (_, j) => { const a = (j / 48) * 2 * Math.PI; return [x, c + h * Math.sin(a), w * Math.cos(a)]; })), { mat: white, tag: 'body', over: 'legs' });
    // What is painted on the body, as thin panels that follow it.
    const panel = (p, mat) => { const a = p[1].map((v, k) => v - p[0][k]), b = p.at(-1).map((v, k) => v - p[0][k]), q = unit(cross(a, b)), n = q[2] * Math.sign(mean(p)[2]) < 0 ? q.map(v => -v) : q; m.keep({ faces: [{ kind: 'cap', p, holes: [], n }], mat, on: 'body', noShadow: true }); };
    const lay = (pts, mat) => panel(pts.map(([x, d]) => skin(x, d)), mat);
    // A blue band under the windows, in short lengths so that it follows the body.
    const xs = Array.from({ length: 31 }, (_, i) => -16.4 + i * 1.08);
    xs.slice(1).forEach((x, i) => { const w = (q) => 1 - 0.65 * Math.max(0, (-11 - q) / 6); lay([[xs[i], -14 - 7 * w(xs[i])], [x + 0.01, -14 - 7 * w(x)], [x + 0.01, -14 + 5 * w(x)], [xs[i], -14 + 5 * w(xs[i])]], blue); });
    for (let i = 0; i < 25; i++) { const x = -11.6 + i * 0.86; if (i === 12) continue; lay([[x - 0.17, 11], [x - 0.1, 8.5], [x + 0.1, 8.5], [x + 0.17, 11], [x + 0.17, 19], [x + 0.1, 21.5], [x - 0.1, 21.5], [x - 0.17, 19]], paint('#173457', 0.9)); }
    // Doors, front and back.
    const seam = paint('#7d8ba0', 0.3);
    for (const x of [-13.4, 10.6]) for (let k = 0; k < 6; k++) { const d = -16 + k * 8.4, e = d + 8.5; for (const q of [x - 0.42, x + 0.38]) lay([[q, d], [q + 0.05, d], [q + 0.05, e], [q, e]], seam); if (k === 0 || k === 5) lay([[x - 0.42, k ? e - 1.2 : d], [x + 0.43, k ? e - 1.2 : d], [x + 0.43, k ? e : d + 1.2], [x - 0.42, k ? e : d + 1.2]], seam); }
    // The pilots' windows, round the nose.
    for (const s of [1, -1]) for (const [x0, x1, x2, x3] of [[-16.35, -15.75, -15.1, -15.5], [-15.66, -14.85, -14.7, -15.0]]) {
      const p = [[x0, 0.36], [x1, 0.34], [x2, 0.98], [x3, 1.02]].map(([x, y]) => { const [, c, h, w] = bodyAt(x), z = w * Math.sqrt(Math.max(0.02, 1 - ((y - c) / h) ** 2)); return [x, y, s * (z + 0.015)]; });
      panel(p, paint('#142c4a', 0.95));
    }
  });
}

/** A flat, swept blade from its root to its tip. Each section is [span, height, front x, chord, thickness]; `put` places it in space. */
function blade(m, sections, put, more) {
  const FOIL = [[0, 0], [0.03, 0.32], [0.12, 0.5], [0.35, 0.5], [0.7, 0.24], [1, 0.02], [0.7, -0.16], [0.35, -0.34], [0.12, -0.34], [0.03, -0.2]];
  const tip = sections.at(-1), all = [...sections, [tip[0] + 0.02, tip[1], tip[2] + tip[3] * 0.45, tip[3] * 0.05, 0.001]];
  return mesh(m, all.map(([s, y, x, c, h]) => FOIL.map(([u, v]) => put(s, y + v * h, x + u * c))), more);
}

function wing(m, side) {
  m.part('wings', () => {
    const put = (s, y, x) => [x, y, side * s];
    blade(m, [[1.2, -1.0, -5.2, 7.4, 0.9], [5.6, -0.62, -2.3, 4.6, 0.55], [16.2, 0.45, 4.3, 1.7, 0.2]], put, { mat: grey, tag: `wing${side}`, ...(side > 0 && { over: 'body' }) });
    // The turned-up tip.
    blade(m, [[16.2, 0.45, 4.4, 1.6, 0.16], [16.6, 1.2, 5.0, 1.2, 0.12], [16.9, 2.5, 6.0, 0.6, 0.07]], put, { mat: blue, over: `wing${side}` });
  });
}

function engine(m, side, t) {
  const z = side * 5.7, y = -1.95, tag = `engine${side}`;
  m.part('engines', () => {
    m.ext({ pts: [[-3.4, -1.0], [-0.4, -0.95], [1.4, -0.72], [0.6, -0.5], [-2.2, -0.62]], from: z - 0.14, to: z + 0.14, bevel: 0.04, mat: grey, noShadow: true });
    const turn = (line, more) => mesh(m, line.map(([x, r]) => Array.from({ length: 36 }, (_, j) => { const a = (j / 36) * 2 * Math.PI; return [x, y + r * Math.sin(a), z + r * Math.cos(a)]; })), more);
    turn([[-0.6, 0.62], [0.3, 0.5], [1.1, 0.2], [1.3, 0.02]], { mat: M.dark, tag: `cone${side}` });
    turn([[-5.0, 1.02], [-4.2, 0.95], [-4.0, 0.9]], { mat: paint('#2b3547', 0.4), flip: true, tag: `mouth${side}` });
    m.ext({ pts: circle(0.95, 32).map(([a, b]) => [a - z, b + y]), axis: 'x', from: -4.05, to: -4.0, mat: M.black, on: `mouth${side}` });
    for (let i = 0; i < 12; i++) { const a = (i + ((t * SPIN) % 1)) * 30 * D, b = a + 0.2; m.ext({ pts: [[0.25, a - 0.12], [0.92, b - 0.1], [0.92, b + 0.12], [0.25, a + 0.2]].map(([r, q]) => [-z + r * Math.cos(q), y + r * Math.sin(q)]), axis: 'x', from: -4.12, to: -4.08, mat: M.steel, on: `mouth${side}`, noShadow: true, loop: SPIN }); }
    m.move(at(-4.12, y, z, 90), () => m.lathe({ line: [[0.3, 0], [0.2, 0.24], [0.02, 0.42]], n: 24, mat: paint('#dfe6ef', 0.5), on: `mouth${side}`, noShadow: true }));
    turn(smooth([[-5.0, 1.02], [-5.08, 1.1], [-4.9, 1.2], [-3.6, 1.28], [-1.8, 1.1], [-0.5, 0.78]], 14), { mat: blue, over: `mouth${side}`, tag });
    turn([[-5.02, 1.0], [-5.1, 1.09], [-5.02, 1.17], [-4.86, 1.215]], { mat: M.chrome, on: tag });
  });
}

function tail(m) {
  m.part('tail', () => {
    for (const side of [-1, 1]) blade(m, [[0.3, 1.25, 13.6, 3.5, 0.32], [6.1, 1.7, 17.2, 1.4, 0.13]], (s, y, x) => [x, y, side * s], { mat: grey, ...(side > 0 && { over: 'body' }) });
    blade(m, [[1.3, 0, 10.6, 6.6, 0.42], [2.6, 0, 12.4, 5.2, 0.36], [7.9, 0, 16.4, 2.5, 0.2]], (s, y, x) => [x, s, y], { mat: blue, tag: 'fin', over: 'body' });
  });
}

/** Three legs with two wheels each. The front one swings forward and up; the ones under the wings swing in towards the body. */
function legs(m, up) {
  const pair = (r, gap, long) => {
    m.rod([0, 0.3, 0], [0, -long, 0], 0.13, M.chrome, { n: 14, tag: 'legs', noShadow: true });
    m.rod([0, 0.3, 0], [0, -long * 0.5, 0], 0.19, M.white, { n: 14, tag: 'legs', noShadow: true });
    for (const s of [-1, 1]) { const z = s * gap; m.ext({ pts: circle(r, 32, 0, -long), from: z - 0.2, to: z + 0.2, bevel: 0.08, mat: M.rubber, crease: 60, tag: 'legs' }); m.ext({ pts: circle(r * 0.5, 24, 0, -long), from: z + 0.2, to: z + 0.22, bevel: 0.01, mat: M.steel, tag: 'legs' }); }
  };
  m.part('wheels', () => {
    m.move(at(-13.2, -1.3, 0, -100 * up), () => pair(0.46, 0.32, 2.3));
    for (const s of [-1, 1]) m.move(at(1.6, -0.95, s * 3.0).multiply(turnX(s * 92 * up)), () => pair(0.62, 0.42, 2.7));
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** People sit above the floor and their bags ride below it. The wings hold the fuel. Each engine has a big fan in front. */
function inside(m) {
  for (let i = 0; i < 19; i++) for (const s of [-1, 1]) if (i !== 9) seat(m, { x: -11.3 + i * 1.15, y: -0.35, z: s > 0 ? [0.3, 1.6] : [-1.6, -0.3], s: 1.15 });
  for (const s of [-1, 1]) seat(m, { x: -15.4, y: -0.25, z: s > 0 ? [0.15, 0.85] : [-0.85, -0.15], s: 1.2, part: 'pilots' });
  m.part('bags', () => { for (const [x0, n] of [[-10.4, 5], [4.2, 4]]) for (let i = 0; i < n; i++) for (const [z, h] of [[-0.95, 0.75], [0.05, 0.95]]) m.box({ x: [x0 + i * 0.95, x0 + i * 0.95 + 0.82], y: [-1.6, -1.6 + h - (i % 2) * 0.2], z: [z, z + 0.85], bevel: 0.08, r: 0.1, mat: i % 2 ? M.steel : M.worn }); });
  m.part('fuel', () => { for (const side of [-1, 1]) blade(m, [[2.1, -1.0, -3.5, 4.6, 0.6], [5.6, -0.64, -1.5, 3.0, 0.38], [13.2, 0.13, 2.9, 1.5, 0.18]], (s, y, x) => [x, y, side * s], { mat: M.steel }); });
  m.part('core', () => { for (const side of [-1, 1]) {
    const z = side * 5.7, y = -1.95, disc = (x, r, n, w) => { for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; m.ext({ pts: [[0.24, a - 0.13], [r, a - 0.16], [r, a + 0.16], [0.24, a + 0.13]].map(([q, b]) => [-z + q * Math.cos(b), y + q * Math.sin(b)]), axis: 'x', from: x, to: x + w, bevel: 0.01, mat: M.steel }); } m.rod([x, y, z], [x + w, y, z], 0.27, M.worn, { n: 24 }); };
    disc(-4.3, 0.96, 14, 0.14); for (const [i, r] of [0.7, 0.62, 0.55].entries()) disc(-3.4 + i * 0.42, r, 12, 0.12);
    m.rod([-4.1, y, z], [1.0, y, z], 0.1, M.chrome, { n: 14 }); m.rod([-2.05, y, z], [-1.2, y, z], 0.55, M.dark, { n: 32, bevel: 0.12 });
    for (const [i, r] of [0.55, 0.64].entries()) disc(-0.95 + i * 0.42, r, 12, 0.12); m.rod([0.0, y, z], [1.2, y, z], 0.22, M.dark, { n: 24, bevel: 0.1 });
  } });
}
export const views = {
  topics: ['jet', 'airplane', 'plane', 'jet plane', 'jet engine', 'airliner'],
  whole: { says: 'A jet plane carries lots of people high up in the sky.' },
  parts: {
    says: 'The engines push it along. Air moves over the wings and lifts it up.',
    shows: [
      { name: 'Wings', hue: 'orange', of: ['wings'], at: [2.4, -0.1, 11], tells: 'They lift the plane into the air.' },
      { name: 'Engine', hue: 'amber', of: ['engines'], at: [-2.6, -1.9, 6.7], tells: 'It pushes the plane forward.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [-9, 1.4, 1.45], tells: 'It is where the people sit.' },
      { name: 'Tail', hue: 'purple', of: ['tail'], at: [15.6, 5.2, 0.2], tells: 'It keeps the plane flying straight.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [-13.2, -3.6, 0.55], tells: 'They fold away when it flies.' },
    ],
  },
  inside: {
    says: 'People sit on top, and their bags ride below. The wings are full of fuel for the engines.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Pilot seats', hue: 'cyan', of: ['pilots'], at: [-15.2, 0.2, 0.85], tells: 'They are for the two pilots.' },
      { name: 'Seats', hue: 'blue', of: ['seats'], at: [-5.4, 0.35, 1.6], tells: 'They are for everyone else.' },
      { name: 'Bags', hue: 'pink', of: ['bags'], at: [-8.2, -1.2, 0.9], tells: 'They ride under the floor.' },
      { name: 'Fuel', hue: 'purple', of: ['fuel'], at: [1.8, -0.2, 9], tells: 'It is what the engines burn.' },
      { name: 'Engine', hue: 'amber', of: ['core'], at: [-1.6, -1.6, 6.15], put: [36, 100], tells: 'It sucks in air and blows it out.' },
    ],
  },
};
