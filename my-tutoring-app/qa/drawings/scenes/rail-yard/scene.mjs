/**
 * Rail yard: a switcher engine and short freight cars, each a layer of its own that the page moves along the tracks. The
 * camera stands far away with a long lens, so a car looks the same wherever it stands and the page only shifts it.
 * Metres; the rail top is y = 0; the main track is z = 0. Every car and the engine are built with their middle at x = 0.
 */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { dice, glassDark, line, lump, patch, vents } from '../../kit/parts.mjs';

export const view = { from: [-66, 84, 168], to: [0, 0, 6], fov: 17, size: 1600 };
/** Where the tracks lie. */
export const TRACKS = [0, 8, 16];
const under = paint('#20262f', 0.35, 0.6), SECONDS = 2, SPIN = 4;

const rolling = (build) => ({ motion: { seconds: SECONDS, frames: 4, build: (t) => { const m = new Model(); m.time = t; build(m, t); return m; } } });
export const layers = {
  yard: rolling(yard),
  engine: rolling(engine),
  'car-red': rolling((m, t) => boxcar(m, t, '#d02a2a')),
  'car-blue': rolling((m, t) => boxcar(m, t, '#1d5fd6')),
  'car-yellow': rolling((m, t) => boxcar(m, t, '#f2b90f')),
  'car-green': rolling((m, t) => boxcar(m, t, '#17914b')),
  'car-coal': rolling(coal),
  'car-logs': rolling(logs),
};

function yard(m) {
  const x0 = -58, x1 = 58;
  m.part('track', () => { for (const z of TRACKS) {
    m.ext({ pts: [[2.4, -0.62], [1.75, -0.3], [-1.75, -0.3], [-2.4, -0.62]].map(p => [p[0] - z, p[1]]), axis: 'x', from: x0, to: x1, mat: paint('#39414e', 0.05), tag: `bed${z}`, noShadow: true });
    for (let x = x0 + 0.3; x < x1 - 0.3; x += 0.8) m.box({ x: [x, x + 0.3], y: [-0.3, -0.18], z: [z - 1.3, z + 1.3], bevel: 0.01, mat: paint('#5b4d40', 0.1), noShadow: true, over: `bed${z}`, tag: `ties${z}` });
    for (const s of [-0.75, 0.75]) { m.box({ x: [x0, x1], y: [-0.18, -0.03], z: [z + s - 0.06, z + s + 0.06], mat: paint('#5a3d2b', 0.2), over: `ties${z}`, tag: `web${z}${s}`, noShadow: true }); m.box({ x: [x0, x1], y: [-0.03, 0], z: [z + s - 0.05, z + s + 0.05], mat: M.chrome, over: `web${z}${s}`, noShadow: true }); }
  } });
  // Light towers and a signal behind the main track.
  for (const x of [-17, 10]) m.part('light-tower', () => {
    m.rod([x, -0.6, -6], [x, 8.2, -6], 0.16, M.steel, { n: 14, noShadow: true });
    m.box({ x: [x - 1.5, x + 1.5], y: [8.1, 8.32], z: [-6.12, -5.88], bevel: 0.03, mat: M.steel, noShadow: true });
    for (const k of [-1.1, 0, 1.1]) { m.box({ x: [x + k - 0.4, x + k + 0.4], y: [8.32, 8.95], z: [-6.1, -5.75], bevel: 0.05, mat: M.graphite, noShadow: true, tag: `lamp${x}${k}` }); patch(m, x + k - 0.32, 8.4, x + k + 0.32, 8.87, -5.75, { color: '#fff4cf', gloss: 1 }); }
  });
}

function bogie(m, cx, t) {
  const r = 0.44, deg = ((t * SPIN) % 1) * 90;
  m.part('wheels', () => { for (const dx of [-0.85, 0.85]) m.move(at(cx + dx, r), () => {
    m.ext({ pts: circle(r, 32), from: 0.69, to: 0.82, bevel: 0.03, mat: M.worn });
    m.ext({ pts: circle(r, 24), from: -0.82, to: -0.69, mat: M.dark });
    for (let i = 0; i < 4; i++) { const a = ((i * 90 + deg) * Math.PI) / 180; m.ext({ pts: circle(0.08, 8, 0.28 * Math.cos(a), 0.28 * Math.sin(a)), from: 0.82, to: 0.825, mat: M.gap, loop: SPIN }); }
  }); });
  m.part('trucks', () => m.ext({ pts: round([[-1.15, 0.36], [-1.15, 0.6], [-0.42, 0.82], [0.42, 0.82], [1.15, 0.6], [1.15, 0.36], [0.62, 0.36], [0.34, 0.22], [-0.34, 0.22], [-0.62, 0.36]], 0.07).map(p => [p[0] + cx, p[1]]), from: 0.9, to: 1.04, bevel: 0.03, mat: under }));
}
/** The running gear and couplers of a car whose body is 8 m long. */
function gear(m, t, half = 4, bogies = 2.6) {
  bogie(m, -bogies, t); bogie(m, bogies, t);
  m.part('frame', () => {
    m.box({ x: [-half, half], y: [0.9, 1.14], z: [-0.45, 0.45], bevel: 0.03, mat: under });
    for (const s of [-1, 1]) m.box({ x: s < 0 ? [-half - 0.5, -half] : [half, half + 0.5], y: [0.82, 1.06], z: [-0.14, 0.14], bevel: 0.03, mat: M.steel });
  });
}

function boxcar(m, t, colour) {
  const mat = paint(colour, 0.5, 0.12);
  gear(m, t);
  m.part('body', () => {
    m.ext({ pts: round([[-1.4, 1.14], [1.4, 1.14], [1.4, 3.75], [0, 4.1], [-1.4, 3.75]], [0, 0, 0.1, 0.8, 0.1]), axis: 'x', from: -4, to: 4, bevel: 0.04, mat, tag: 'body' });
    for (let i = 0; i < 9; i++) { const a = -3.9 + i * 0.96; if (a > -1.4 && a < 1.2) continue; m.box({ x: [a, a + 0.14], y: [1.24, 3.65], z: [1.4, 1.48], bevel: 0.03, mat, on: 'body' }); }
    m.box({ x: [-1.15, 1.15], y: [1.24, 3.55], z: [1.4, 1.5], bevel: 0.03, mat, on: 'body' });
    for (const k of [-0.55, 0, 0.55]) line(m, [[k, 1.34], [k, 3.45]], 1.5, 0.05);
    m.rod([0.85, 1.6, 1.56], [0.85, 2.7, 1.56], 0.035, M.chrome, { on: 'body' });
    for (let i = 0; i < 6; i++) m.box({ x: [-4.09, -4.03], y: [1.4 + i * 0.38, 1.45 + i * 0.38], z: [0.75, 1.25], mat: M.chrome, on: 'body' });
  });
}
function coal(m, t) {
  const mat = paint('#5b6472', 0.45, 0.25), rnd = dice(5), black = [paint('#262a33', 0.45), paint('#171a21', 0.55), paint('#353a45', 0.45)];
  gear(m, t);
  m.part('body', () => {
    m.box({ x: [-4, 4], y: [1.14, 3.05], z: [-1.4, 1.4], bevel: 0.04, mat, tag: 'body' });
    for (let i = 0; i < 8; i++) m.box({ x: [-3.95 + i * 1.11, -3.81 + i * 1.11], y: [1.2, 2.98], z: [1.4, 1.5], bevel: 0.03, mat, on: 'body' });
    m.box({ x: [-4.05, 4.05], y: [2.95, 3.12], z: [1.4, 1.55], bevel: 0.03, mat, on: 'body' });
  });
  m.part('coal', () => {
    m.ext({ pts: round([[-1.3, 3.05], [1.3, 3.05], [0.7, 3.6], [-0.7, 3.6]], 0.2), axis: 'x', from: -3.85, to: 3.85, bevel: 0.35, mat: black[1], crease: 50, tag: 'heap', over: 'body', noShadow: true });
    for (let i = 0; i < 70; i++) { const z = (rnd() - 0.4) * 2.2, r = 0.13 + rnd() * 0.15; lump(m, [-3.7 + rnd() * 7.4, 3.6 - Math.max(0, Math.abs(z) - 0.6) * 0.75, Math.min(1.2, z)], r, i, black, 0, { noShadow: true, over: 'heap' }); }
  });
}
function logs(m, t) {
  const bark = paint('#8a5a33', 0.12), cut = paint('#e2bd84', 0.2);
  gear(m, t);
  m.part('body', () => m.box({ x: [-4, 4], y: [1.14, 1.4], z: [-1.4, 1.4], bevel: 0.04, mat: M.graphite, tag: 'deck' }));
  m.part('logs', () => {
    const r = 0.46, rows = [[1.86, [-0.94, 0, 0.94]], [2.66, [-0.47, 0.47]], [3.46, [0]]];
    let i = 0;
    for (const [y, zs] of rows) for (const z of zs) {
      const tag = `log${y}${z}`, b = i++ % 3 * 0.12;
      m.rod([-3.8 + b, y, z], [3.75 + b, y, z], r, bark, { n: 26, bevel: 0.03, tag });
      m.rod([-3.83 + b, y, z], [-3.8 + b, y, z], r - 0.05, cut, { n: 26, over: tag, noShadow: true });
      m.rod([-3.845 + b, y, z], [-3.83 + b, y, z], r * 0.45, paint('#c99a5c', 0.2), { n: 20, over: tag, noShadow: true });
    }
  });
  m.part('stakes', () => { for (const x of [-3, 0, 3]) m.box({ x: [x - 0.09, x + 0.09], y: [1.2, 3.0], z: [1.4, 1.54], bevel: 0.03, mat: M.steel }); });
}

/** An end-cab switcher, 12 m long, its cab at the back. */
function engine(m, t) {
  const body = paint('#e4eaf3', 0.6, 0.12), band = paint('#f59e0b', 0.5, 0.1), dark = paint('#18233a', 0.55, 0.2), rail = paint('#f5c542', 0.5);
  gear(m, t, 6, 3.7);
  m.part('frame', () => {
    m.box({ x: [-6, 6], y: [1.14, 1.42], z: [-1.45, 1.45], bevel: 0.03, mat: dark, tag: 'deck' });
    patch(m, -5.9, 1.2, 5.9, 1.34, 1.45, band);
    m.ext({ pts: [[-6.32, 0.25], [-6.2, 0.25], [-6, 0.95], [-6, 1.14], [-6.12, 1.14]], from: -1.35, to: 1.35, bevel: 0.02, mat: under });
    m.box({ x: [-1.7, 1.7], y: [0.42, 1.12], z: [-1.2, 1.2], bevel: 0.08, mat: under });
    for (const x of [-5.95, 5.35]) for (let i = 0; i < 3; i++) m.box({ x: [x, x + 0.6], y: [0.36 + i * 0.27, 0.4 + i * 0.27], z: [1.15, 1.5], bevel: 0.01, mat: M.steel });
  });
  m.part('hood', () => {
    m.ext({ pts: round([[-0.92, 1.42], [0.92, 1.42], [0.92, 3.35], [0.6, 3.6], [-0.6, 3.6], [-0.92, 3.35]], [0, 0, 0.12, 0.12, 0.12, 0.12]), axis: 'x', from: -5.2, to: 2.7, bevel: 0.06, mat: body, tag: 'hood', over: 'deck' });
    vents(m, -4.7, 2.2, -3.3, 3.1, 0.92, 7); vents(m, -0.9, 2.5, 0.3, 3.1, 0.92, 5);
    for (const x of [-3, -2.1, -1.2, 0.6, 1.5]) line(m, [[x, 1.55], [x, 3.2]], 0.92, 0.03);
    patch(m, -5.1, 1.75, 2.65, 1.98, 0.92, band);
    m.rod([-1.4, 3.6, 0], [-1.4, 4.1, 0], 0.22, M.graphite, { n: 22, bevel: 0.03, over: 'hood' });
    m.rod([0.5, 3.6, 0], [0.5, 3.95, 0], 0.4, M.graphite, { n: 26, bevel: 0.04, over: 'hood' });
    for (const y of [2.5, 2.95]) m.rod([-5.3, y, 0], [-5.2, y, 0], 0.17, { color: '#fff4cf', gloss: 1 }, { n: 20, on: 'hood' });
  });
  m.part('cab', () => {
    m.ext({ pts: round([[-1.42, 1.42], [1.42, 1.42], [1.42, 4.1], [0, 4.45], [-1.42, 4.1]], [0, 0, 0.12, 0.9, 0.12]), axis: 'x', from: 2.7, to: 5.5, bevel: 0.05, mat: body, tag: 'cab', over: 'deck' });
    for (const [a, b] of [[2.95, 4.0], [4.2, 5.25]]) {
      m.ext({ pts: round(rect(a - 0.05, 2.75, b + 0.05, 3.85), 0.1), from: 1.42, to: 1.45, mat: M.black, on: 'cab', noShadow: true });
      m.ext({ pts: round(rect(a, 2.8, b, 3.8), 0.08), from: 1.45, to: 1.46, mat: glassDark, on: 'cab', noShadow: true });
    }
    for (const z of [-1.2, 0.98]) m.ext({ pts: round(rect(-z - 0.22, 3.05, -z, 3.85), 0.05), axis: 'x', from: 2.66, to: 2.7, mat: glassDark, on: 'cab', noShadow: true });
    patch(m, 2.75, 1.75, 5.45, 1.98, 1.42, band);
  });
  m.part('handrails', () => {
    for (const x of [-5.7, -3.8, -1.9, 0, 1.9]) m.rod([x, 1.42, 1.38], [x, 2.35, 1.38], 0.028, rail, { n: 8 });
    m.rod([-5.7, 2.35, 1.38], [2.6, 2.35, 1.38], 0.03, rail, { n: 8 });
    for (const z of [-1.3, 1.38]) m.rod([-5.85, 1.42, z], [-5.85, 2.35, z], 0.03, rail, { n: 8 });
  });
}
