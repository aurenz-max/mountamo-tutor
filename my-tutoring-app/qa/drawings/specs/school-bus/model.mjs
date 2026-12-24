/** A school bus at a stop: its door side is away; its stop sign swings out and its lamps flash. Metres; it faces left. */
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark, line, through, wheel } from '../../kit/parts.mjs';
import { axle, engine, gearbox, seat, shaft, steering, tank } from '../../kit/workings.mjs';

export const view = { from: [-14, 4.8, 17], to: [0.2, 1.65, 0], fov: 32, size: 1000 };
const bus = paint('#f5a70c', 0.62, 0.15), D = Math.PI / 180, W = 1.2;
const swing = (t) => through(t, [[0.06, 0], [0.26, 90], [0.76, 90], [0.96, 0]]);
export const motion = { seconds: 9, frames: 54, turn: 6, build };

export function build(t = 0.5) {
  const m = new Model();
  m.time = t;
  m.part('frame', () => m.box({ x: [-4.4, 5.1], y: [0.52, 0.82], z: [-0.7, 0.7], bevel: 0.03, mat: M.frame }));
  for (const side of [-1, 1]) { wheel(m, { x: -3.55, r: 0.5, z: 1.14, side, width: 0.3, rim: M.black, dish: M.steel }); wheel(m, { x: 3.0, r: 0.5, z: 1.14, side, width: 0.54, rim: M.black, dish: M.steel }); }
  hood(m);
  body(m);
  sign(m, swing(t));
  return m;
}
const arch = (cx, r, lo, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI - (i / n) * Math.PI; return [cx + r * Math.cos(a), Math.max(lo, 0.5 + r * Math.sin(a))]; });

function hood(m) {
  m.part('hood', () => {
    m.ext({ pts: [...arch(-3.55, 0.62, 0.62), [-2.75, 0.62], [-2.75, 1.78], ...round([[-2.75, 1.78], [-4.4, 1.55], [-4.6, 1.35], [-4.6, 0.62]], [0, 0.12, 0.12, 0.05]).slice(1)], from: -1.02, to: 1.02, bevel: 0.1, mat: bus, crease: 24, tag: 'hood' });
    line(m, [[-4.45, 1.32], [-2.8, 1.45]], 1.02);
    m.ext({ pts: round(rect(-0.55, 0.78, 0.55, 1.3), 0.06), axis: 'x', from: -4.64, to: -4.6, bevel: 0.012, mat: M.black, on: 'hood' });
    for (let i = 0; i < 5; i++) m.box({ x: [-4.66, -4.64], y: [0.84 + i * 0.09, 0.88 + i * 0.09], z: [-0.5, 0.5], mat: M.steel, on: 'hood' });
    m.box({ x: [-4.86, -4.62], y: [0.46, 0.74], z: [-1.16, 1.16], bevel: 0.05, mat: M.black });
  });
  m.part('lights', () => { for (const z of [-0.78, 0.78]) { m.rod([-4.6, 1.08, z], [-4.64, 1.08, z], 0.15, M.chrome, { n: 28, bevel: 0.01, on: 'hood' }); m.rod([-4.64, 1.08, z], [-4.655, 1.08, z], 0.12, M.lamp, { n: 28, bevel: 0.006, on: 'hood' }); } });
}

function body(m) {
  m.part('body', () => {
    const side = [[-2.75, 0.62], ...arch(3.0, 0.62, 0.62), [5.2, 0.62], ...round([[5.2, 0.62], [5.2, 2.92], [-2.5, 2.92], [-2.75, 1.75]], [0, 0.2, 0.18, 0.04]).slice(1)];
    m.ext({ pts: side, from: -W, to: W, bevel: 0.12, mat: bus, crease: 20, tag: 'body' });
    for (const [y, x0, x1] of [[0.92, -2.65, 2.5], [0.92, 3.5, 5.1], [1.24, -2.65, 5.1], [1.52, -2.65, 5.1]]) m.paint({ p: rect(x0, y, x1, y + 0.05).map(p => [...p, W]), n: [0, 0, 1], mat: M.black });
    // The driver's window, then the row the children sit behind.
    const pane = (x0, x1, y0, y1, slope = 0) => { m.ext({ pts: round([[x0, y0], [x1, y0], [x1, y1], [x0 + slope, y1]], 0.05), from: W, to: W + 0.012, bevel: 0.004, mat: M.black, on: 'body' }); m.ext({ pts: round([[x0 + 0.04, y0 + 0.04], [x1 - 0.04, y0 + 0.04], [x1 - 0.04, y1 - 0.04], [x0 + slope + 0.02, y1 - 0.04]], 0.04), from: W + 0.012, to: W + 0.016, mat: glassDark, on: 'body' }); m.paint({ p: [[x0 + slope, (y0 + y1) / 2, W + 0.016], [x1, (y0 + y1) / 2, W + 0.016]], n: [0, 0, 1], mat: M.black, width: 0.03 }); };
    pane(-2.55, -1.75, 1.72, 2.5, 0.16);
    for (let i = 0; i < 8; i++) pane(-1.6 + i * 0.82, -0.88 + i * 0.82, 1.8, 2.5);
    // The windshield on the slant above the hood.
    m.move(at(-2.75, 1.75, 0, Math.atan2(1.17, 0.25) / D - 90), () => {
      m.ext({ pts: round(rect(-1.06, 0.08, 1.06, 0.86), 0.08), axis: 'x', from: -0.02, to: 0, bevel: 0.006, mat: M.black, on: 'body' });
      for (const [a, b] of [[-1.02, -0.03], [0.03, 1.02]]) m.ext({ pts: round(rect(a, 0.12, b, 0.82), 0.06), axis: 'x', from: -0.026, to: -0.021, mat: glassDark, on: 'body' });
      for (const [z, beat, c] of [[-0.85, 0, '#ff2a2a'], [0.85, 1, '#ff2a2a'], [-0.55, 0, '#ff9d1c'], [0.55, 1, '#ff9d1c']]) {
        m.rod([0, 1.0, z], [-0.05, 1.0, z], 0.1, { color: c, gloss: 0.7 }, { n: 24, bevel: 0.01, on: 'body' });
        if (c === '#ff2a2a') m.rod([-0.05, 1.0, z], [-0.056, 1.0, z], 0.1, { color: c, glow: 3.2 }, { n: 24, blink: beat, on: 'body', noShadow: true });
      }
    });
    m.box({ x: [-1.2, 4.6], y: [2.92, 2.97], z: [-0.8, 0.8], bevel: 0.02, mat: bus });
    m.box({ x: [5.2, 5.42], y: [0.5, 0.76], z: [-1.15, 1.15], bevel: 0.04, mat: M.black });
  });
  m.part('words', () => letters(m, 'SCHOOL BUS', -0.1, 2.6, 0.2, W));
  m.part('mirrors', () => { for (const z of [-1, 1]) { m.rod([-4.2, 1.5, z * 0.95], [-4.35, 1.95, z * 1.25], 0.018, M.black, { n: 8 }); m.box({ x: [-4.42, -4.32], y: [1.85, 2.15], z: z > 0 ? [1.12, 1.38] : [-1.38, -1.12], bevel: 0.03, mat: M.black }); } });
}

/** Block capitals as strokes on a side wall. */
const GLYPH = { A: [[0, 0, 0, 0.7, 0.5, 1, 1, 0.7, 1, 0], [0, 0.42, 1, 0.42]], X: [[0, 0, 1, 1], [0, 1, 1, 0]], I: [[0.5, 0, 0.5, 1]], S: [[1, 1, 0, 1, 0, 0.5, 1, 0.5, 1, 0, 0, 0]], C: [[1, 1, 0, 1, 0, 0, 1, 0]], H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], O: [[0, 0, 0, 1, 1, 1, 1, 0, 0, 0]], L: [[0, 1, 0, 0, 1, 0]], B: [[0, 0, 0, 1, 0.9, 1, 0.9, 0.5, 0, 0.5, 1, 0.5, 1, 0, 0, 0]], U: [[0, 1, 0, 0, 1, 0, 1, 1]], T: [[0, 1, 1, 1], [0.5, 1, 0.5, 0]], P: [[0, 0, 0, 1, 1, 1, 1, 0.5, 0, 0.5]] };
export const strokes = (word, x, y, h) => [...word].flatMap((ch, i) => (GLYPH[ch] ?? []).map(l => Array.from({ length: l.length / 2 }, (_, k) => [x + i * h * 0.95 + l[k * 2] * h * 0.6, y + l[k * 2 + 1] * h])));
function letters(m, word, x, y, h, z) { const host = m.solids.find(s => s.tag === 'body'); for (const s of strokes(word, x, y, h)) m.paint({ p: s.map(p => [...p, z]), n: [0, 0, 1], mat: M.black, width: h * 0.2 }, host); }

function sign(m, deg) {
  // Hinged at its front edge beside the driver; shut, it lies flat along the bus.
  m.part('stop-sign', () => {
    m.box({ x: [-1.72, -1.62], y: [1.08, 1.5], z: [W, W + 0.05], bevel: 0.01, mat: M.black, tag: 'hinge' });
    m.move(at(-1.67, 1.28, W + 0.07).multiply(turnY(-deg)), () => {
      const R = 0.43, oct = (r) => Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * 2 * Math.PI; return [0.6 + r * Math.cos(a), r * Math.sin(a)]; });
      m.box({ x: [0, 0.2], y: [-0.04, 0.04], z: [-0.012, 0.012], mat: M.black });
      m.ext({ pts: oct(R), from: -0.014, to: 0.014, bevel: 0.004, mat: M.white, tag: 'sign' });
      for (const s of [1, -1]) {
        m.paint({ p: oct(R * 0.9).map(p => [...p, s * 0.014]), n: [0, 0, s], mat: M.red });
        const h = 0.17, x0 = 0.6 - (4 * h * 0.95 - h * 0.35) / 2;
        for (const l of strokes('STOP', x0, -h / 2, h)) m.paint({ p: l.map(p => [s > 0 ? p[0] : 1.2 - p[0], p[1], s * 0.014]), n: [0, 0, s], mat: M.white, width: 0.032 });
      }
    });
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
/** The engine is under the hood and turns a long shaft to the back wheels. Children sit in pairs of high-backed seats. */
function inside(m) {
  engine(m, { x: [-4.35, -3.05], y: [0.8, 1.42], w: 0.66, n: 6 });
  gearbox(m, { x: [-3.03, -2.2], y: 1.0, r: 0.26, part: 'shaft' });
  shaft(m, [-2.12, 0.98, 0], [2.8, 0.55, 0], 0.06); axle(m, { x: 3.0, y: 0.5, w: 0.8, r: 0.07, part: 'shaft' });
  tank(m, { x: [-0.3, 1.2], y: [0.52, 0.92], z: [0.38, 1.02], part: 'fuel' });
  for (let i = 0; i < 8; i++) for (const z of [[-1.02, -0.2], [0.2, 1.02]]) seat(m, { x: -1.2 + i * 0.8, y: 1.32, z, s: 1.05 });
  seat(m, { x: -2.0, y: 1.32, z: [0.35, 0.9], s: 1, part: 'driver' }); steering(m, { at: [-2.5, 1.75, 0.62], foot: [-3.1, 0.95, 0.5], r: 0.23, part: 'driver' });
}
export const views = {
  whole: { says: 'A school bus takes many children to school and home again.' },
  parts: {
    says: 'When the bus stops, the stop sign swings out. Then every car has to wait.',
    shows: [
      { name: 'Hood', hue: 'amber', of: ['hood'], at: [-3.6, 1.35, 1.02], tells: 'It covers the engine.' },
      { name: 'Body', hue: 'blue', of: ['body', 'words'], at: [1.5, 1.1, 1.2], tells: 'It is where the children sit.' },
      { name: 'Stop sign', hue: 'pink', of: ['stop-sign'], at: [-1.9, 1.3, 2.0], put: [22, 103], tells: 'It tells the cars to wait.' },
      { name: 'Mirror', hue: 'purple', of: ['mirrors'], at: [-4.42, 2.0, 1.25], tells: 'It shows the driver who is near.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [3.0, 0.14, 1.14], tells: 'They roll the bus along.' },
      { name: 'Lights', hue: 'orange', of: ['lights'], at: [-4.65, 1.08, 0.78], tells: 'They shine on the road.' },
    ],
  },
  inside: {
    says: 'There are lots of seats inside. The engine turns a long shaft under the floor, and it turns the back wheels.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [-3.7, 1.3, 0.34], tells: 'It makes the power.' },
      { name: 'Driver’s seat', hue: 'pink', of: ['driver'], at: [-1.95, 1.8, 0.9], tells: 'It is where the driver sits and steers.' },
      { name: 'Seats', hue: 'blue', of: ['seats'], at: [2.2, 1.7, 1.02], tells: 'They hold all the children.' },
      { name: 'Shaft', hue: 'cyan', of: ['shaft'], at: [-0.9, 0.86, 0.05], put: [44, 106], tells: 'It spins and turns the back wheels.' },
      { name: 'Fuel tank', hue: 'orange', of: ['fuel'], at: [0.45, 0.72, 1.03], tells: 'It holds the fuel for the engine.' },
    ],
  },
};
