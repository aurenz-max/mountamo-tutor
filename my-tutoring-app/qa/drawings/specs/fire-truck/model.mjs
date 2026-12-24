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

const HERE = 0.46;
/** Where a place on the raised ladder is: `l` along it from its foot, `h` out from its rungs. */
const onLadder = (l, h, z = 0) => { const a = rise(HERE) * D; return [3.9 - l * Math.cos(a) + h * Math.sin(a), 3.0 + l * Math.sin(a) + h * Math.cos(a), z]; };

/** What works inside: the engine under the cab turns the pump behind it, which takes water from the tank and sends it up the ladder. */
function inside(m) {
  const out = reach(HERE), join = (part, pts, r, mat = M.steel) => m.part(part, () => { for (let i = 1; i < pts.length; i++) { m.rod(pts[i - 1], pts[i], r, mat, { n: 18 }); if (i < pts.length - 1) m.ball({ at: pts[i], r, mat }); } });
  m.part('engine', () => {
    m.box({ x: [-3.5, -2.15], y: [0.85, 1.35], z: [-0.4, 0.4], bevel: 0.03, r: 0.05, mat: M.steel });
    m.box({ x: [-3.42, -2.23], y: [1.35, 1.6], z: [-0.33, 0.33], bevel: 0.03, r: 0.04, mat: M.dark });
    for (let i = 0; i < 6; i++) m.move(at(-3.32 + i * 0.2, 1.6), () => m.ext({ pts: circle(0.075, 20), axis: 'y', from: 0, to: 0.08, bevel: 0.02, mat: M.worn }));
    for (const x of [-3.2, -2.9, -2.6]) m.rod([x, 0.95, 0.46], [x, 1.22, 0.46], 0.07, M.worn, { n: 18, bevel: 0.02 });
  });
  m.part('pump', () => {
    m.rod([-2.15, 1.08, 0], [-1.05, 1.08, 0], 0.055, M.steel, { n: 16 });
    m.rod([-1.05, 1.08, 0], [-0.88, 1.08, 0], 0.24, M.dark, { n: 32, bevel: 0.03 });
    m.rod([-0.88, 1.08, 0], [-0.5, 1.08, 0], 0.4, M.steel, { n: 44, bevel: 0.06 });
    m.rod([-0.5, 1.08, 0], [-0.36, 1.08, 0], 0.22, M.dark, { n: 32, bevel: 0.03 });
  });
  m.part('tank', () => {
    m.box({ x: [0.15, 3.0], y: [1.3, 2.3], z: [-0.8, 0.8], bevel: 0.05, r: 0.08, mat: M.steel });
    for (const x of [0.86, 1.57, 2.28]) m.box({ x: [x - 0.03, x + 0.03], y: [1.33, 2.27], z: [0.8, 0.83], bevel: 0.01, mat: M.steel });
  });
  join('pipes', [[-0.36, 1.08, 0], [0.45, 1.08, 0], [0.45, 1.3, 0]], 0.09);
  // To the two outlets on the side, where the firefighters join their hoses.
  for (const [y, x] of [[0.92, -0.62], [1.18, -0.76]]) join('pipes', [[x, y, 0.36], [x, y, 0.8], [-0.9, y, 1.0], [-0.9, y, 1.34]], 0.06);
  // Over the tank to the turntable, and up under the ladder in two lengths, the upper one sliding in the lower.
  join('pipes', [[-0.69, 1.46, 0], [-0.69, 2.36, 0], [3.6, 2.36, 0], [3.6, 2.76, 0], onLadder(0, -0.2)], 0.075);
  join('pipes', [onLadder(0, -0.2), onLadder(6.7, -0.2)], 0.075);
  join('pipes', [onLadder(6.7, -0.2), onLadder(7.3 + out, -0.2)], 0.05);
  m.part('nozzle', () => { m.rod(onLadder(7.3 + out, -0.2), onLadder(7.55 + out, -0.2), 0.1, M.steel, { n: 24, bevel: 0.02 }); m.rod(onLadder(7.55 + out, -0.2), onLadder(8.05 + out, -0.2), 0.07, M.steel, { n: 24, bevel: 0.02 }); });
}

export const views = {
  whole: { says: 'A fire truck carries water, hoses and a very long ladder.' },
  parts: {
    says: 'The turntable spins. The ladder rises and reaches out.',
    build,
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Cab', hue: 'blue', of: ['cab', 'cab-glass', 'face'], at: [-2.6, 1.25, 1.22], put: [24, 104], tells: 'The firefighters sit in here.' },
      { name: 'Lockers', hue: 'purple', of: ['body'], at: [1.7, 1.8, 1.23], put: [104, 90], tells: 'They hold all the fire tools.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels', 'wheel'], at: [3.2, 0.53, 1.25], put: [70, 104], tells: 'They roll the truck to the fire.' },
      { name: 'Turntable', hue: 'pink', of: ['ladder-base'], at: [4.0, 2.9, 0.63], tells: 'It turns the ladder around.' },
      { name: 'Ladder', hue: 'orange', of: ['ladder'], at: onLadder(5, 0.2, 0.5), tells: 'It reaches up very high.' },
      { name: 'Lamps', hue: 'amber', of: ['beacons'], at: [-3.6, 2.9, 0.3], tells: 'They flash so everyone moves away.' },
    ],
  },
  inside: {
    says: 'The engine turns the pump. The pump pushes water from the tank through the pipes, right to the top of the ladder.',
    build: () => { const m = build(HERE); inside(m); return m; },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-2.9, 1.3, 0.4], tells: 'It makes the truck go.' },
      { name: 'Pump', hue: 'purple', of: ['pump'], at: [-0.69, 1.2, 0.38], tells: 'It pushes the water out fast.' },
      { name: 'Water tank', hue: 'blue', of: ['tank'], at: [1.9, 1.8, 0.83], put: [92, 102], tells: 'It holds lots of water.' },
      { name: 'Water pipe', hue: 'cyan', of: ['pipes'], at: onLadder(4, -0.2), tells: 'It takes the water up the ladder.' },
      { name: 'Nozzle', hue: 'orange', of: ['nozzle'], at: onLadder(7.8 + reach(HERE), -0.2), tells: 'It sprays water on the fire.' },
    ],
  },
};
