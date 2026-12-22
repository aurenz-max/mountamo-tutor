/** A fire engine with an aerial ladder: the ladder rises and reaches out, and the lamps flash. Metres; it faces left. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { beacon, cabOver, chassis, face, line, pin, ram, through, wheel } from '../../kit/parts.mjs';

export const view = { from: [-15.5, 5.6, 20], to: [0.35, 2.9, 0], fov: 31, size: 1050 };
const red = paint('#c0121c', 0.68, 0.15), white = paint('#edf1f5', 0.6), shut = paint('#aab4c1', 0.45), alloy = paint('#ccd5e0', 0.6), D = Math.PI / 180;
const rise = (t) => through(t, [[0.05, 1], [0.4, 40], [0.72, 40], [0.97, 1]]), reach = (t) => through(t, [[0.25, 0], [0.5, 3.4], [0.64, 3.4], [0.86, 0]]);
export const motion = { seconds: 13, frames: 78, turn: 8, build };

export function build(t = 0.46) {
  const m = new Model();
  m.time = t;
  chassis(m, -3.6, 5.2);
  for (const side of [-1, 1]) { wheel(m, { x: -2.6, r: 0.53, z: 1.2, side, width: 0.34 }); wheel(m, { x: 3.2, r: 0.53, z: 1.2, side, width: 0.56, dual: true }); }
  cabOver(m, { F: -4.3, B: -1.35, lo: 0.6, hi: 2.75, w: 1.2, belt: 1.62, mat: red, trim: white, doors: 2, lean: 0.2, roof: white, arch: { x: -2.6, y: 0.53, r: 0.66 } });
  face(m, { F: -4.3, w: 1.2, y0: 0.92, y1: 1.42, bumper: [0.48, 0.84] });
  m.part('beacons', () => { for (const [i, z] of [-0.8, -0.3, 0.3, 0.8].entries()) beacon(m, -3.6, 2.8, z, i % 2 ? '#1d5bff' : '#ff1f2e', i % 2, { d: 0.42 }); beacon(m, 5.0, 2.45, 0.95, '#ff1f2e', 0); });
  body(m);
  ladder(m, rise(t), reach(t));
  return m;
}

function body(m) {
  const w = 1.2;
  m.part('body', () => {
    const arch = Array.from({ length: 15 }, (_, i) => { const a = Math.PI - (i / 14) * Math.PI; return [3.2 + 0.68 * Math.cos(a), Math.max(0.6, 0.53 + 0.68 * Math.sin(a))]; });
    m.ext({ pts: [[-1.25, 0.6], ...arch, [5.3, 0.6], [5.3, 2.4], [-1.25, 2.4]], from: -w, to: w, bevel: 0.04, mat: red, crease: 24, tag: 'body' });
    m.paint({ p: rect(-1.2, 1.2, 2.42, 1.32).map(p => [...p, w]), n: [0, 0, 1], mat: white }); m.paint({ p: rect(3.98, 1.2, 5.25, 1.32).map(p => [...p, w]), n: [0, 0, 1], mat: white });
    for (const [x0, x1, y0] of [[-0.55, 0.85, 1.42], [1.0, 2.4, 1.42], [2.55, 3.85, 1.42], [4.0, 5.1, 1.42], [-0.55, 0.85, 0.7], [1.0, 2.35, 0.7]]) {
      const y1 = y0 > 1 ? 2.2 : 1.12;
      m.ext({ pts: rect(x0, y0, x1, y1), from: w, to: w + 0.02, bevel: 0.008, mat: shut, on: 'body' });
      for (let i = 1; i < Math.round((y1 - y0) / 0.09); i++) line(m, [[x0 + 0.03, y0 + i * 0.09], [x1 - 0.03, y0 + i * 0.09]], w + 0.02, 0.012, M.graphite);
    }
    // The pump panel behind the cab.
    m.ext({ pts: rect(-1.15, 0.75, -0.65, 2.2), from: w, to: w + 0.02, bevel: 0.008, mat: alloy, on: 'body' });
    for (let i = 0; i < 3; i++) for (const x of [-1.02, -0.78]) m.move(at(x, 2.02 - i * 0.22), () => m.ext({ pts: circle(0.07, 18), from: w + 0.02, to: w + 0.035, bevel: 0.01, mat: M.white, on: 'body' }));
    for (const y of [0.92, 1.18]) m.move(at(-0.9, y), () => { m.ext({ pts: circle(0.1, 20), from: w + 0.02, to: w + 0.14, bevel: 0.02, mat: M.chrome, on: 'body' }); });
    m.box({ x: [-1.25, 5.3], y: [2.4, 2.46], z: [-w, w], bevel: 0.015, mat: alloy, tag: 'roof' });
    m.rod([-0.4, 2.62, 1.12], [2.2, 2.62, 1.12], 0.02, M.chrome, { n: 8 });
    for (const x of [-0.4, 0.9, 2.2]) m.rod([x, 2.46, 1.12], [x, 2.62, 1.12], 0.018, M.chrome, { n: 8 });
  });
}

function ladder(m, deg, out) {
  const foot = [3.9, 3.0];
  m.part('ladder-base', () => {
    m.ext({ pts: circle(0.72, 40, 3.6, 0), axis: 'y', from: 2.46, to: 2.6, bevel: 0.02, mat: M.steel });
    m.box({ x: [3.0, 4.3], y: [2.6, 2.72], z: [-0.7, 0.7], bevel: 0.03, mat: red });
    for (const z of [-0.62, 0.52]) m.ext({ pts: round([[3.45, 2.72], [4.25, 2.72], [4.08, 3.14], [3.74, 3.14]], [0, 0, 0.12, 0.12]), from: z, to: z + 0.1, bevel: 0.02, mat: red });
  });
  const c = Math.cos(deg * D), s = Math.sin(deg * D), P = (l, h) => [foot[0] - l * c + h * s, foot[1] + l * s + h * c];
  m.part('ladder', () => {
    for (const z of [-0.57, 0.57]) ram(m, [3.1, 2.76], P(1.75, 0.0), z, 0.06, 0.55 + 0.1, M.graphite);
    m.move(at(...foot), () => pin(m, 0, 0, 0.1, 0.62));
    m.move(at(...foot, 0, 180 - deg), () => {
      // In here x runs up the ladder and -y is its upper side.
      const flight = (from, length, w, n, low) => {
        for (const z of [-w, w - 0.05]) {
          m.box({ x: [from, from + length], y: [low - 0.07, low + 0.07], z: [z, z + 0.05], bevel: 0.012, mat: alloy });
          m.box({ x: [from, from + length], y: [low - 0.46, low - 0.41], z: [z, z + 0.05], bevel: 0.01, mat: alloy, noShadow: true });
          const bays = Math.round(length / 0.62), p = length / bays;
          for (let i = 0; i < bays; i++) m.rod([from + i * p, low - (i % 2 ? 0.41 : 0.07), z + 0.025], [from + (i + 1) * p, low - (i % 2 ? 0.07 : 0.41), z + 0.025], 0.017, alloy, { n: 6, noShadow: true });
        }
        for (let i = 0; i < n; i++) { const x = from + ((i + 0.5) * length) / n; m.rod([x, low, -w + 0.05], [x, low, w - 0.05], 0.022, alloy, { n: 6, noShadow: true }); }
      };
      flight(-0.3, 7.1, 0.5, 17, 0);
      flight(0.5 + out, 6.7, 0.4, 16, -0.13);
      m.box({ x: [7.0 + out, 7.25 + out], y: [-0.5, 0], z: [-0.46, 0.46], bevel: 0.03, mat: red });
    });
  });
}
