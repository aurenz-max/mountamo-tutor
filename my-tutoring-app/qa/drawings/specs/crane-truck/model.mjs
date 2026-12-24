/** A mobile crane: it lifts a steel beam and swings it round. Metres; the truck faces left. */
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { cabOver, chassis, face, glassDark, line, pin, ram, through, vents, wheel } from '../../kit/parts.mjs';
import { vertsOf } from '../../kit/solids.mjs';
import { engine, hoses, pump } from '../../kit/workings.mjs';

export const view = { from: [-17, 6.5, 22], to: [-0.6, 4.3, 0], fov: 33, size: 1050 };
const yellow = paint('#f2a90f', 0.55, 0.25), deck = paint('#d8930a', 0.5, 0.35), beam = paint('#b5432a', 0.35), D = Math.PI / 180;
const BOOM = 52, HEEL = [1.2, 2.5];
const swing = (t) => through(t, [[0.32, -16], [0.52, 16], [0.8, 16], [0.98, -16]]), cable = (t) => through(t, [[0.04, 6.1], [0.32, 3.6], [0.52, 3.6], [0.66, 5.2], [0.74, 5.2], [0.86, 3.6], [0.99, 6.1]]);
export const motion = { seconds: 12, frames: 72, turn: 8, build };

export function build(t = 0.4) {
  const m = new Model();
  m.time = t;
  m.part('frame', () => {
    m.box({ x: [-4.6, 4.7], y: [0.85, 1.25], z: [-0.75, 0.75], bevel: 0.04, mat: M.frame });
    m.box({ x: [-2.35, 4.7], y: [1.25, 1.42], z: [-1.25, 1.25], bevel: 0.03, mat: deck, tag: 'deck' });
    m.box({ x: [-1.5, 0.35], y: [0.62, 1.22], z: [0.8, 1.22], bevel: 0.04, r: 0.05, mat: M.graphite });
  });
  for (const side of [-1, 1]) for (const x of [-3.6, -2.2, 1.5, 2.8]) wheel(m, { x, r: 0.55, z: 1.25, side, width: 0.36, dish: yellow });
  cabOver(m, { F: -5.2, B: -3.0, lo: 0.75, hi: 2.45, w: 1.15, belt: 1.55, mat: yellow, trim: M.black, arch: { x: -3.6, y: 0.55, r: 0.66 } });
  face(m, { F: -5.2, w: 1.15, y0: 0.95, y1: 1.32, bumper: [0.5, 0.85], metal: M.graphite });
  // Legs that hold it steady.
  m.part('legs', () => { for (const x of [-1.75, 4.2]) for (const z of [-1, 1]) {
    m.box({ x: [x - 0.14, x + 0.14], y: [0.95, 1.2], z: z > 0 ? [1.25, 2.2] : [-2.2, -1.25], bevel: 0.03, mat: yellow });
    m.rod([x, 0.1, z * 2.1], [x, 0.95, z * 2.1], 0.07, M.chrome, { n: 20 });
    m.ext({ pts: circle(0.3, 28, x, -z * 2.1), axis: 'y', from: 0, to: 0.1, bevel: 0.03, mat: M.graphite });
  } });
  m.move(at(0.6, 0, 0).multiply(turnY(swing(t))).multiply(at(-0.6, 0, 0)), () => upper(m, cable(t)));
  return m;
}

function upper(m, drop) {
  m.part('turntable', () => {
    m.ext({ pts: circle(0.75, 44, 0.6, 0), axis: 'y', from: 1.42, to: 1.6, bevel: 0.02, mat: M.steel });
    m.ext({ pts: round(rect(-0.9, -1.1, 3.0, 1.1), 0.12), axis: 'y', from: 1.6, to: 1.78, bevel: 0.03, mat: yellow });
    m.box({ x: [2.3, 3.4], y: [1.78, 2.6], z: [-1.15, 1.15], bevel: 0.1, r: 0.1, mat: M.graphite });
    m.box({ x: [1.55, 2.28], y: [1.78, 2.35], z: [0.42, 1.08], bevel: 0.04, mat: yellow, tag: 'engine' });
    m.paint({ p: rect(1.65, 1.95, 2.18, 2.2).map(p => [...p, 1.08]), n: [0, 0, 1], mat: M.gap });
    for (const z of [-0.42, 0.32]) m.ext({ pts: round([[0.6, 1.78], [1.75, 1.78], [1.4, 2.72], [1.02, 2.72]], [0, 0, 0.18, 0.18]), from: z, to: z + 0.1, bevel: 0.02, mat: yellow });
  });
  m.part('crane-cab', () => {
    m.ext({ pts: round([[-0.75, 1.78], [0.5, 1.78], [0.5, 3.2], [-0.35, 3.2], [-0.78, 2.4]], [0.04, 0, 0.1, 0.12, 0.08]), from: 0.44, to: 1.12, bevel: 0.03, mat: yellow, tag: 'cab2' });
    m.ext({ pts: round([[-0.66, 2.1], [0.36, 2.1], [0.36, 3.06], [-0.28, 3.06], [-0.66, 2.38]], 0.07), from: 1.12, to: 1.135, bevel: 0.005, mat: M.black, over: 'cab2', tag: 'pane' });
    m.ext({ pts: round([[-0.62, 2.14], [0.32, 2.14], [0.32, 3.02], [-0.26, 3.02], [-0.62, 2.4]], 0.06), from: 1.135, to: 1.14, mat: glassDark, over: ['cab2', 'pane'] });
    m.move(at(-0.78, 2.4, 0, Math.atan2(0.8, 0.43) / D - 90), () => m.ext({ pts: round(rect(-1.05, 0.04, -0.5, 0.82), 0.06), axis: 'x', from: -0.012, to: -0.003, mat: M.black, over: 'cab2', tag: 'pane' }));
    m.move(at(-0.78, 2.4, 0, Math.atan2(0.8, 0.43) / D - 90), () => m.ext({ pts: round(rect(-1.02, 0.07, -0.53, 0.79), 0.05), axis: 'x', from: -0.018, to: -0.013, mat: glassDark, over: ['cab2', 'pane'] }));
  });
  // The telescopic boom: four boxes, each inside the last.
  const c = Math.cos(BOOM * D), s = Math.sin(BOOM * D), B = (l, h = 0) => [HEEL[0] - l * c - h * s, HEEL[1] + l * s - h * c];
  m.part('boom', () => {
    ram(m, [-0.15, 1.98], B(3.0, 0.32), 0, 0.13, 1.9, M.graphite);
    const steps = [[-0.35, 4.5, 0.34], [4.5, 6.6, 0.28], [6.6, 8.5, 0.225], [8.5, 10.1, 0.18]];
    m.move(at(...HEEL, 0, 180 - BOOM), () => {
      for (const [a, b, h] of steps) {
        m.ext({ pts: rect(a, -h, b, h), from: -h * 0.85, to: h * 0.85, bevel: 0.03, mat: yellow });
        m.ext({ pts: rect(b - 0.12, -h - 0.035, b, h + 0.035), from: -h * 0.85 - 0.035, to: h * 0.85 + 0.035, bevel: 0.015, mat: M.graphite });
      }
      for (const z of [-0.2, 0.14]) m.ext({ pts: round([[10.1, -0.2], [10.7, 0.05], [10.7, 0.32], [10.1, 0.25]], 0.1), from: z, to: z + 0.06, bevel: 0.015, mat: yellow });
      m.ext({ pts: circle(0.17, 28, 10.55, 0.16), from: -0.1, to: 0.1, bevel: 0.03, mat: M.steel });
    });
    m.move(at(...HEEL), () => pin(m, 0, 0, 0.13, 0.42));
  });
  const tip = B(10.55, 0.16), x = tip[0] - 0.15, y = tip[1] - drop;
  m.part('hook', () => {
    for (const z of [-0.05, 0.05]) m.rod([x, y + 0.4, z], [x, tip[1], z], 0.018, M.graphite, { n: 6, noShadow: true });
    m.box({ x: [x - 0.16, x + 0.16], y: [y, y + 0.42], z: [-0.13, 0.13], bevel: 0.05, r: 0.06, mat: M.red });
    m.ext({ pts: round([[0.05, 0], [0.05, -0.12], [0.16, -0.22], [0.1, -0.38], [-0.08, -0.38], [-0.14, -0.26], [-0.06, -0.24], [-0.02, -0.3], [0.05, -0.29], [0.07, -0.22], [-0.05, -0.12], [-0.05, 0]], 0.03).map(p => [p[0] + x, p[1] + y]), from: -0.04, to: 0.04, bevel: 0.012, mat: M.steel, convex: false });
  });
  m.part('load', () => {
    const top = y - 1.15, L = 1.7;
    for (const d of [-1.1, 1.1]) m.rod([x + d, top + 0.02, 0], [x, y - 0.3, 0], 0.016, M.steel, { n: 6, noShadow: true });
    m.box({ x: [x - L, x + L], y: [top - 0.36, top - 0.31], z: [-0.18, 0.18], bevel: 0.012, mat: beam });
    m.box({ x: [x - L, x + L], y: [top - 0.31, top - 0.05], z: [-0.025, 0.025], mat: beam });
    m.box({ x: [x - L, x + L], y: [top - 0.05, top], z: [-0.18, 0.18], bevel: 0.012, mat: beam });
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
const onBoom = (l, h = 0, z = 0) => { const c = Math.cos(BOOM * D), s = Math.sin(BOOM * D); return [HEEL[0] - l * c - h * s, HEEL[1] + l * s - h * c, z]; };
/** Where a place on the turning part is, when the crane is drawn. */
const turned = ([x, y, z]) => { const a = swing(0.4) * D, d = x - 0.6; return [0.6 + d * Math.cos(a) + z * Math.sin(a), y, -d * Math.sin(a) + z * Math.cos(a)]; };
/** The winch behind the boom winds the cable, which runs up the boom and over a wheel to the hook. The pump feeds the ram under the boom. */
function inside(m) {
  m.move(at(0.6, 0, 0).multiply(turnY(swing(0.4))).multiply(at(-0.6, 0, 0)), () => {
    engine(m, { x: [1.5, 2.25], y: [1.8, 2.36], z: 0.76, w: 0.46, n: 4, fan: false });
    pump(m, { x: [1.05, 1.47], y: 2.02, z: 0.76, r: 0.15 });
    hoses(m, 'pump', [[[1.08, 2.0, 0.76], [0.6, 1.9, 0.6], [0.15, 1.85, 0.3], [-0.12, 1.98, 0.14]]], 0.045);
    m.part('winch', () => { m.rod([2.0, 2.78, -0.3], [2.0, 2.78, 0.3], 0.21, M.worn, { n: 32, tag: 'winding' }); for (const z of [-0.36, 0.3]) m.ext({ pts: circle(0.34, 36, 2.0, 2.78), from: z, to: z + 0.06, bevel: 0.012, mat: M.steel }); for (const z of [-0.44, 0.38]) m.ext({ pts: round([[1.72, 1.8], [2.28, 1.8], [2.12, 2.84], [1.88, 2.84]], 0.05), from: z, to: z + 0.05, bevel: 0.01, mat: M.dark }); });
    const top = onBoom(10.55, -0.05);
    m.part('cable', () => { m.rod([1.93, 3.0, 0], top, 0.035, M.steel, { n: 8 }); m.ext({ pts: circle(0.22, 30, onBoom(10.55, 0.16)[0], onBoom(10.55, 0.16)[1]), from: -0.06, to: 0.06, bevel: 0.02, mat: M.steel }); });
  });
}
const drop = cable(0.4), hookAt = [onBoom(10.55, 0.16)[0] - 0.15, onBoom(10.55, 0.16)[1] - drop];
const weight = (s) => s.part === 'turntable' && Math.min(...vertsOf(s).map(p => p[0])) > 2.0 && Math.max(...vertsOf(s).map(p => p[1])) > 2.5;
const rope = (s) => s.part === 'hook' && Math.max(...vertsOf(s).map(p => p[1])) > 9;
export const views = {
  whole: { says: 'A crane lifts very heavy things up high.' },
  parts: {
    says: 'The boom reaches up. The hook holds the load. The legs and the weight stop the crane tipping over.',
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Boom', hue: 'orange', of: ['boom'], at: turned(onBoom(5.5, 0, 0.24)), tells: 'It reaches up very high.' },
      { name: 'Hook', hue: 'pink', of: ['hook'], at: turned([hookAt[0], hookAt[1] + 0.2, 0.13]), tells: 'It holds the heavy load.' },
      { name: 'Crane cab', hue: 'purple', of: ['crane-cab'], at: turned([0.1, 2.0, 1.12]), tells: 'It is where the crane driver sits.' },
      { name: 'Truck cab', hue: 'blue', of: ['cab', 'grille'], at: [-4.0, 1.35, 1.15], tells: 'It is where you drive the truck.' },
      { name: 'Legs', hue: 'amber', of: ['legs'], at: [4.2, 1.08, 2.0], tells: 'They hold the crane steady.' },
      { name: 'Weight', hue: 'cyan', of: [weight], at: turned([2.9, 2.2, 1.15]), tells: 'It stops the crane tipping over.' },
    ],
  },
  inside: {
    says: 'The winch winds the cable in. The cable runs up over a wheel, and the hook goes up.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: turned([1.9, 2.2, 1.0]), tells: 'It makes the power.' },
      { name: 'Oil pump', hue: 'purple', of: ['pump'], at: turned([1.25, 2.05, 0.9]), tells: 'It pushes oil to the ram.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], at: turned([-0.33, 3.3, 0.1]), tells: 'It gets longer and lifts the boom.' },
      { name: 'Winch', hue: 'orange', of: ['winch'], at: turned([2.0, 2.78, 0.37]), tells: 'It winds the cable in and out.' },
      { name: 'Cable', hue: 'cyan', of: ['cable', rope], at: turned(onBoom(6.5, -0.25)), tells: 'It pulls the hook up.' },
      { name: 'Hook', hue: 'pink', of: ['hook'], at: turned([hookAt[0], hookAt[1] + 0.2, 0.13]), tells: 'It holds the heavy load.' },
    ],
  },
};
