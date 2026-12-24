/** A red toy wagon with blocks in it, rolling. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.5, 1.7, 3.5], to: [-0.12, 0.3, 0], fov: 27, size: 1000 };
const red = paint('#cc1f2a', 0.88), dark = paint('#8f141d', 0.6), D = Math.PI / 180, R = 0.13, SPIN = 20;
export const motion = { seconds: 6, frames: 36, build };
const X = [-0.46, 0.5], Z = 0.24, Y0 = 0.22, Y1 = 0.4; // the box

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  m.part('wheels', () => { for (const x of [-0.33, 0.36]) wheel(m, x, -1, t); });
  m.part('frame', () => { for (const x of [-0.33, 0.36]) { m.rod([x, R, -0.24], [x, R, 0.24], 0.014, M.steel, { n: 12, tag: 'axle' }); m.box({ x: [x - 0.03, x + 0.03], y: [R, Y0], z: [-0.12, 0.12], bevel: 0.006, mat: M.black, over: 'axle', tag: 'axle' }); } });
  box(m);
  m.part('wheels', () => { for (const x of [-0.33, 0.36]) wheel(m, x, 1, t); });
  handle(m, t);
  return m;
}

function wheel(m, x, side, t) {
  const z = 0.27, tag = `tyre${x}${side}`;
  if (side < 0) { m.ext({ pts: circle(R, 40, x, R), from: -z, to: -z + 0.055, bevel: 0.014, mat: M.rubber, crease: 60 }); return; }
  m.move(at(x, R), () => {
    m.ext({ pts: circle(R, 48), from: z - 0.055, to: z, bevel: 0.014, mat: M.rubber, crease: 60, tag, over: 'box' });
    m.ext({ pts: circle(0.08, 40), from: z, to: z + 0.008, bevel: 0.004, mat: M.white, on: tag });
    for (let i = 0; i < 5; i++) { const a = (i + ((t * SPIN) % 1)) * 72 * D; m.ext({ pts: circle(0.013, 16, 0.05 * Math.cos(a), 0.05 * Math.sin(a)), from: z + 0.008, to: z + 0.0085, mat: M.gap, loop: SPIN, on: tag }); }
    m.ext({ pts: circle(0.024, 24), from: z + 0.008, to: z + 0.022, bevel: 0.007, mat: red, on: tag });
  });
}

function edge(m, keep, more) {
  const [a, b] = X, rim = round(rect(a, -Z, b, Z), 0.05, 5).map(([x, z]) => [x, Y1, -z]), full = rim.flatMap((p, i) => { const q = rim[(i + 1) % rim.length]; return [0, 0.25, 0.5, 0.75].map(k => p.map((v, j) => v + (q[j] - v) * k)); });
  const start = full.findIndex((p, i) => keep(p) && !keep(full.at(i - 1))), run = full.map((_, i) => full[(start + i) % full.length]).filter(keep);
  tube(m, run, 0.011, red, { n: 10, up: [0, 1, 0], ...more });
}

function box(m) {
  const [a, b] = X, w = 0.018, corner = 0.05;
  m.part('box', () => {
    m.box({ x: [a + 0.03, b - 0.03], y: [Y0, Y1], z: [-Z, -Z + w], bevel: 0.004, mat: red, tag: 'far' });
    m.box({ x: [b - w, b], y: [Y0, Y1], z: [-Z + 0.02, Z - 0.02], bevel: 0.004, mat: red, tag: 'far' });
  });
  m.part('box', () => {
    m.ext({ pts: round(rect(a + 0.02, -Z + 0.02, b - 0.02, Z - 0.02), 0.03), axis: 'y', from: Y0 + 0.002, to: Y0 + 0.018, mat: dark, over: 'far', tag: 'floor' });
  });
  m.part('box', () => edge(m, (p) => p[2] <= 0.03 && p[0] >= a + 0.02, { on: 'far' }));
  const cube = (x, y, z, s, color) => m.move(at(x, y, z), () => m.box({ x: [-s, s], y: [0, 2 * s], z: [-s, s], bevel: 0.01, mat: paint(color, 0.6), on: 'floor' }));
  // Far ones first, since they are painted in this order.
  m.part('blocks', () => { cube(0.3, Y0 + 0.02, -0.06, 0.11, '#1f9d5b'); cube(-0.02, Y0 + 0.02, -0.1, 0.1, '#f2b417'); cube(-0.27, Y0 + 0.02, -0.08, 0.1, '#1f6fe0'); cube(0.07, Y0 + 0.02, 0.12, 0.085, '#1f6fe0'); cube(-0.12, Y0 + 0.02, 0.12, 0.085, '#f2b417'); });
  m.part('box', () => {
    m.box({ x: [a, a + w], y: [Y0, Y1], z: [-Z + 0.02, Z - 0.02], bevel: 0.004, mat: red, over: 'floor', tag: 'nose' });
    m.box({ x: [a + 0.01, b - 0.01], y: [Y0, Y1], z: [Z - w, Z], bevel: 0.004, mat: red, over: 'floor', tag: 'box' });
    m.paint({ p: rect(a + 0.09, Y0 + 0.06, b - 0.09, Y0 + 0.085).map(p => [...p, Z]), n: [0, 0, 1], mat: M.white });
    // The rim, in two halves: the far one behind the blocks, the near one over the side.
    edge(m, (p) => p[2] > -0.1 || p[0] < a + 0.12, { over: 'box' });
  });
}

/** The handle dips and lifts, as when someone pulls. */
function handle(m, t) {
  const deg = -(26 + 9 * Math.sin(t * 2 * Math.PI));
  m.part('handle', () => m.move(at(-0.44, 0.17, 0, deg), () => {
    m.rod([0, 0, 0], [-0.62, 0, 0], 0.013, M.black, { n: 14, tag: 'pole', over: 'nose' });
    tube(m, [[-0.61, 0, 0], ...smooth([[-0.68, 0, 0.06], [-0.76, 0, 0.055], [-0.785, 0, 0], [-0.76, 0, -0.055], [-0.68, 0, -0.06]], 16), [-0.61, 0, 0]], 0.011, M.black, { n: 12, up: [0, 1, 0], over: 'pole', ends: false });
  }));
}

// ── Views ────────────────────────────────────────────────────────────────────
export const views = {
  whole: { says: 'A wagon helps you move things that are heavy to carry.' },
  parts: {
    says: 'Put things in the box. Pull the handle. The wheels roll.',
    plain: (s) => s.part === 'blocks',
    shows: [
      { name: 'Box', hue: 'orange', of: ['box'], at: [0.1, 0.35, 0.24], tells: 'It holds your things.' },
      { name: 'Handle', hue: 'purple', of: ['handle'], at: [-0.72, 0.31, 0.013], tells: 'It is for pulling the wagon.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [0.36, 0.03, 0.27], tells: 'They roll along the ground.' },
    ],
  },
  inside: {
    says: 'Each axle is a bar that joins two wheels. The wheels turn on it, so the wagon is easy to pull.',
    shows: [
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [0.36, 0.03, 0.27], tells: 'They turn round and round.' },
      { name: 'Axle', hue: 'amber', of: ['frame'], at: [-0.33, 0.135, -0.05], put: [30, -4], tells: 'It is a bar between two wheels.' },
    ],
  },
};
