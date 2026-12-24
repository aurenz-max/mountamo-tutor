/** A pickup truck, driving, with crates in its bed. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark, line } from '../../kit/parts.mjs';
import { axle, engine, gearbox, pipe, shaft, tank } from '../../kit/workings.mjs';

export const view = { from: [-8.4, 3.9, 10.2], to: [0.05, 0.86, 0], fov: 31, size: 1000 };
const red = paint('#c4202b', 0.88), trim = paint('#141a26', 0.5), wood = paint('#b98450', 0.15), slat = paint('#8a5c33', 0.1), D = Math.PI / 180;
const W = 0.98, C = 0.86, FX = -1.72, RX = 1.72, R = 0.4, SPIN = 30;
export const motion = { seconds: 6, frames: 24, build };
const arch = (cx, r, lo, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [cx + r * Math.cos(a), Math.max(lo, R + r * Math.sin(a))]; });

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  m.part('wheels', () => { for (const x of [FX, RX]) m.ext({ pts: circle(R, 40, x, R), from: -0.96, to: -0.7, bevel: 0.05, mat: M.rubber, crease: 60 }); });
  bed(m); body(m); cab(m); front(m);
  for (const x of [FX, RX]) wheel(m, x, t);
  return m;
}

function wheel(m, x, t) {
  const z = 0.97, turn = ((t * SPIN) % 1) * 60, tag = `tyre${x}`;
  m.part('wheels', () => m.move(at(x, R), () => {
    m.ext({ pts: circle(R, 48), from: z - 0.26, to: z, bevel: 0.055, mat: M.rubber, crease: 60, tag, over: x > 0 ? 'side' : 'body' });
    m.ext({ pts: circle(0.26, 44), from: z, to: z + 0.012, bevel: 0.008, mat: M.chrome, on: tag });
    m.ext({ pts: circle(0.22, 40), from: z + 0.012, to: z + 0.014, mat: trim, on: tag });
    for (let i = 0; i < 6; i++) m.move(at(0, 0, 0, i * 60 + turn), () => m.ext({ pts: [[0.04, -0.045], [0.225, -0.028], [0.225, 0.028], [0.04, 0.045]], from: z + 0.014, to: z + 0.03, bevel: 0.007, mat: M.chrome, loop: SPIN, on: tag }));
    m.ext({ pts: circle(0.07, 28), from: z + 0.03, to: z + 0.05, bevel: 0.012, mat: M.chrome, on: tag });
  }));
}

/** The open back: floor, far side, tailgate, crates, then the near side over them. */
function bed(m) {
  m.part('bed', () => {
    m.box({ x: [0.62, 2.7], y: [0.62, 0.7], z: [-0.9, 0.9], mat: trim, tag: 'floor' });
    m.box({ x: [0.62, 2.7], y: [0.62, 1.16], z: [-W, -W + 0.09], bevel: 0.02, mat: red, over: 'floor', tag: 'inside' });
    m.box({ x: [2.62, 2.7], y: [0.5, 1.16], z: [-W + 0.05, W - 0.05], bevel: 0.02, mat: red, over: 'inside', tag: 'gate' });
    const crate = (x, y, z, w, h, d) => { m.box({ x: [x, x + w], y: [y, y + h], z: [z, z + d], bevel: 0.012, mat: wood, over: 'gate', tag: 'crate' }); for (const q of [0.12, 0.5, 0.88]) { line(m, [[x + 0.02, y + h * q], [x + w - 0.02, y + h * q]], z + d, 0.02, slat); m.paint({ p: [[x, y + h * q, z + 0.02], [x, y + h * q, z + d - 0.02]], n: [-1, 0, 0], mat: slat, width: 0.02 }); } };
    crate(0.85, 0.7, -0.72, 0.7, 0.62, 0.62); crate(1.7, 0.7, -0.72, 0.72, 0.5, 0.66); crate(0.95, 0.7, 0.02, 0.62, 0.52, 0.6); crate(1.75, 0.7, 0.04, 0.66, 0.7, 0.62);
  });
}

function body(m) {
  const well = (x) => m.ext({ pts: arch(x, 0.475, 0.42), from: W - 0.4, to: W - 0.3, mat: paint('#10151f', 0.1), on: x > 0 ? 'side' : 'body' });
  m.part('body', () => {
    // The near side of the bed.
    m.ext({ pts: [[0.62, 0.38], ...arch(RX, 0.48, 0.38), [2.72, 0.38], ...round([[2.72, 0.38], [2.74, 1.18], [0.62, 1.18]], [0, 0.05, 0]).slice(1)], from: W - 0.1, to: W, bevel: 0.03, mat: red, crease: 30, tag: 'side', over: 'crate' });
    well(RX);
    m.ext({ pts: [...arch(FX, 0.48, 0.36), ...round([[0.6, 0.36], [0.6, 1.16], [-0.9, 1.16], [-1.5, 1.14], [-2.56, 1.06], [-2.66, 0.9], [-2.66, 0.36]], [0, 0, 0, 0.5, 0.16, 0.1, 0], 8)], from: -W, to: W, bevel: 0.08, mat: red, crease: 40, tag: 'body', over: 'side' });
    line(m, [[-0.92, 1.08], [-0.98, 0.6], [-0.84, 0.48], [0.44, 0.48], [0.44, 1.1]], W, 0.018);
    m.box({ x: [0.2, 0.38], y: [0.9, 0.94], z: [W, W + 0.025], bevel: 0.008, mat: M.chrome, on: 'body' });
    well(FX);
    m.box({ x: [-1.12, 1.12], y: [0.3, 0.37], z: [W - 0.1, W + 0.08], bevel: 0.02, mat: M.steel, over: 'body' });
  });
}

function cab(m) {
  m.part('cab', () => {
    const a = [-1.12, 1.1], b = [-0.52, 1.8];
    m.ext({ pts: round([a, [0.6, 1.1], [0.52, 1.84], [-0.05, 1.86], b], [0, 0, 0.14, 0.5, 0.12], 8), from: -C, to: C, bevel: 0.1, mat: red, crease: 40, tag: 'cabin', over: 'body' });
    m.ext({ pts: round([[-0.92, 1.18], [0.45, 1.18], [0.4, 1.7], [-0.46, 1.7]], 0.06), from: C, to: C + 0.006, mat: trim, on: 'cabin' });
    m.ext({ pts: round([[-0.84, 1.21], [0.4, 1.21], [0.36, 1.67], [-0.44, 1.67]], 0.05), from: C + 0.006, to: C + 0.012, mat: glassDark, on: 'cabin' });
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.move(at(a[0], a[1], 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D - 90), () => {
      m.ext({ pts: round(rect(-0.76, 0.1, 0.76, long - 0.1), 0.06), axis: 'x', from: -0.012, to: 0, mat: trim, on: 'cabin' });
      m.ext({ pts: round(rect(-0.72, 0.14, 0.72, long - 0.14), 0.05), axis: 'x', from: -0.018, to: -0.013, mat: glassDark, on: 'cabin' });
    });
  });
  m.part('mirrors', () => { for (const s of [-1, 1]) m.box({ x: [-0.96, -0.82], y: [1.16, 1.38], z: s > 0 ? [0.96, 1.18] : [-1.18, -0.96], bevel: 0.035, mat: trim }); });
}

function front(m) {
  m.part('front', () => {
    m.ext({ pts: round(rect(-0.56, 0.62, 0.56, 0.98), 0.05), axis: 'x', from: -2.7, to: -2.64, bevel: 0.015, mat: M.chrome, on: 'body', tag: 'grille' });
    m.ext({ pts: round(rect(-0.5, 0.67, 0.5, 0.93), 0.03), axis: 'x', from: -2.71, to: -2.701, mat: trim, on: 'body' });
    for (const y of [0.75, 0.84]) m.box({ x: [-2.72, -2.71], y: [y, y + 0.025], z: [-0.49, 0.49], mat: M.chrome, on: 'body' });
    for (const s of [-1, 1]) { m.box({ x: [-2.69, -2.6], y: [0.68, 0.94], z: s > 0 ? [0.62, 0.88] : [-0.88, -0.62], bevel: 0.02, mat: M.chrome, on: 'body' }); m.box({ x: [-2.7, -2.69], y: [0.72, 0.9], z: s > 0 ? [0.66, 0.84] : [-0.84, -0.66], mat: M.lamp, on: 'body' }); }
    m.box({ x: [-2.86, -2.66], y: [0.36, 0.55], z: [-0.98, 0.98], bevel: 0.045, r: 0.03, mat: M.chrome, over: 'body' });
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine in front turns a long shaft under the floor, and the shaft turns the back wheels. */
function inside(m) {
  engine(m, { x: [-2.35, -1.4], y: [0.52, 1.02], w: 0.56, n: 4 });
  gearbox(m, { x: [-1.38, -0.7], y: 0.72, r: 0.21 });
  shaft(m, [-0.64, 0.7, 0], [1.55, 0.44, 0], 0.045);
  axle(m, { x: 1.72, y: 0.4, w: 0.72, r: 0.055 });
  tank(m, { x: [0.1, 1.05], y: [0.34, 0.6], z: [0.3, 0.8], part: 'fuel' });
  pipe(m, 'fuel', [[0.1, 0.44, 0.55], [-0.9, 0.44, 0.55], [-1.5, 0.6, 0.4]], 0.02);
}
export const views = {
  topics: ['pickup truck', 'pickup'],
  whole: { says: 'A pickup truck carries things in its open bed.' },
  parts: {
    says: 'People ride in the cab. The boxes ride in the bed.',
    plain: (s) => s.tag === 'crate',
    shows: [
      { name: 'Cab', hue: 'purple', of: ['cab'], at: [0.02, 1.76, 0.86], tells: 'It is where people sit.' },
      { name: 'Bed', hue: 'orange', of: ['bed', (s) => s.tag === 'side'], at: [1.0, 1.0, 0.98], tells: 'It carries boxes and tools.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [-0.3, 0.78, 0.98], tells: 'It is the strong metal outside.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.72, 0.12, 0.97], tells: 'They roll the truck along.' },
      { name: 'Lights', hue: 'amber', of: ['front'], at: [-2.7, 0.81, 0.75], tells: 'They shine on the road at night.' },
      { name: 'Mirror', hue: 'pink', of: ['mirrors'], at: [-0.9, 1.27, 1.18], tells: 'It shows what is behind.' },
    ],
  },
  inside: {
    says: 'The engine turns a long shaft. The shaft turns the back wheels.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-1.9, 0.95, 0.2], tells: 'It burns fuel to make power.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [-1.1, 0.76, 0.18], put: [36, 104], tells: 'They change how fast it goes.' },
      { name: 'Shaft', hue: 'blue', of: ['shaft'], at: [-0.2, 0.65, 0.03], put: [46, 20], tells: 'It spins to turn the back wheels.' },
      { name: 'Axle', hue: 'cyan', of: ['axle'], at: [1.72, 0.4, 0.78], tells: 'It joins the two back wheels.' },
      { name: 'Fuel tank', hue: 'pink', of: ['fuel'], at: [0.6, 0.5, 0.81], tells: 'It holds the fuel for the engine.' },
    ],
  },
};
