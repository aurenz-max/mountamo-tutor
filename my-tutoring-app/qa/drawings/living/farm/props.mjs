/** Things the farm needs that the picture library does not have: the barn, fences, hay, a coop, a windpump. Metres. */
import { Model, at, circle, rect, round, turnX, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { linear, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { add, cross, unit } from '../../kit/solids.mjs';
import { Matrix4 } from 'three';

const shiftZ = (z) => new Matrix4().makeTranslation(0, 0, z);
/** Weathered boards: every board a little different, darker toward the ground. */
const boards = (hex, rnd, gloss = 0.12) => () => { const c = linear(hex), k = 0.78 + 0.4 * rnd(); return { color: hex, gloss, skin: (p) => c.map(v => v * k * (0.72 + 0.28 * Math.min(1, p[1] / 0.9 + 0.15))) }; };
const glass = { color: '#12365a', gloss: 1, clear: true };

export const BARN = { w: 4.6, long: 7.5, eave: 3.5, knee: [3.2, 5.6], ridge: 7.0, door: 1.75, high: 3.25 };
/** A gambrel barn, open at both ends so you can go through. Its ridge runs along z. */
export function barn() {
  const m = new Model(), rnd = dice(7), red = boards('#8f1d18', rnd), trim = paint('#e8e4da', 0.25), inner = boards('#6b4a2c', rnd), roof = boards('#3d4350', rnd, 0.3), { w, long, eave, knee, ridge, door, high } = BARN;
  const roofY = (x) => { const a = Math.abs(x); return a > knee[0] ? eave + ((w - a) / (w - knee[0])) * (knee[1] - eave) : knee[1] + ((knee[0] - a) / knee[0]) * (ridge - knee[1]); };
  m.part('walls', () => {
    const n = 30, s = (2 * long) / n; // the long sides
    for (const side of [-1, 1]) for (let i = 0; i < n; i++) {
      const z = -long + i * s, gap = side > 0 && (i === 7 || i === 22) || side < 0 && (i === 7 || i === 22), x = side * w;
      const X = side > 0 ? [w - 0.09, w] : [-w, -w + 0.09];
      if (gap) { m.box({ x: X, y: [0, 1.45], z: [z + 0.01, z + s - 0.01], mat: red() }); m.box({ x: X, y: [2.45, eave], z: [z + 0.01, z + s - 0.01], mat: red() }); m.box({ x: [x - 0.03, x + 0.03], y: [1.45, 2.45], z: [z, z + s], mat: glass }); for (const [a, b] of [[1.4, 1.5], [2.42, 2.52], [1.93, 1.98]]) m.box({ x: [x - 0.06, x + 0.06], y: [a, b], z: [z - 0.06, z + s + 0.06], mat: trim }); for (const q of [z - 0.08, z + s]) m.box({ x: [x - 0.06, x + 0.06], y: [1.4, 2.52], z: [q, q + 0.08], mat: trim }); continue; }
      m.box({ x: X, y: [0, eave], z: [z + 0.008, z + s - 0.008], mat: red() });
    }
    const k = 34, d = (2 * w) / k; // the ends, with a doorway
    for (const end of [-1, 1]) for (let i = 0; i < k; i++) {
      const x0 = -w + i * d, x1 = x0 + d - 0.012, mid = (x0 + x1) / 2, lo = Math.abs(mid) < door ? high : 0, z = end > 0 ? [long - 0.09, long] : [-long, -long + 0.09], loft = Math.abs(mid) < 0.75;
      const top0 = roofY(x0) - 0.05, top1 = roofY(x1) - 0.05;
      const plank = (a, b0, b1) => m.ext({ pts: [[x0, a], [x1, a], [x1, b1], [x0, b0]], from: z[0], to: z[1], mat: red() });
      if (loft) { plank(lo, 4.0, 4.0); plank(5.5, top0, top1); } else plank(lo, top0, top1);
    }
    for (const end of [-1, 1]) { // white trim round the doorway, the loft hatch and the corners
      const z = end > 0 ? [long, long + 0.06] : [-long - 0.06, -long], b = (x0, y0, x1, y1) => m.box({ x: [x0, x1], y: [y0, y1], z, mat: trim });
      b(-door - 0.18, 0, -door, high + 0.18); b(door, 0, door + 0.18, high + 0.18); b(-door, high, door, high + 0.18);
      b(-0.88, 3.9, 0.88, 4.03); b(-0.88, 5.47, 0.88, 5.6); b(-0.88, 4, -0.75, 5.5); b(0.75, 4, 0.88, 5.5);
      for (const s of [-1, 1]) { b(s > 0 ? w - 0.2 : -w - 0.02, 0, s > 0 ? w + 0.02 : -w + 0.2, eave); }
      // the loft hatch is shut with an X
      m.box({ x: [-0.75, 0.75], y: [4.03, 5.47], z: end > 0 ? [long - 0.06, long - 0.01] : [-long + 0.01, -long + 0.06], mat: red() });
      for (const s of [-1, 1]) m.move(at(0, 4.75, 0, s * 43.8), () => m.box({ x: [-1.02, 1.02], y: [-0.05, 0.05], z: end > 0 ? [long - 0.01, long + 0.03] : [-long - 0.03, -long + 0.01], mat: trim }));
      // sliding doors, pushed open
      for (const s of [-1, 1]) {
        const x0 = s > 0 ? door + 0.22 : -door - 0.22 - 1.85, x1 = x0 + 1.85, Z = end > 0 ? [long + 0.07, long + 0.13] : [-long - 0.13, -long - 0.07], F = end > 0 ? [long + 0.13, long + 0.17] : [-long - 0.17, -long - 0.13];
        for (let i = 0; i < 8; i++) m.box({ x: [x0 + i * 0.231, x0 + i * 0.231 + 0.222], y: [0.08, high], z: Z, mat: red() });
        const f = (a, c, e, g) => m.box({ x: [a, e], y: [c, g], z: F, mat: trim }); f(x0, 0.08, x0 + 0.13, high); f(x1 - 0.13, 0.08, x1, high); f(x0, 0.08, x1, 0.21); f(x0, high - 0.13, x1, high); f(x0, 1.6, x1, 1.72);
        for (const [cy, h] of [[0.9, 1.39], [2.42, 1.4]]) m.move(at((x0 + x1) / 2, cy, 0, s * Math.atan2(h, 1.59) * 57.3), () => m.box({ x: [-1.03, 1.03], y: [-0.055, 0.055], z: F, mat: trim }));
      }
      m.box({ x: [-door - 2.2, door + 2.2], y: [high + 0.19, high + 0.27], z: end > 0 ? [long, long + 0.16] : [-long - 0.16, -long], mat: M.dark });
    }
  });
  m.part('roof', () => {
    const over = 0.45, n = 26, s = (2 * (long + over)) / n, lines = [[[w + 0.35, eave - 0.45], knee], [knee, [0, ridge]]];
    for (const side of [-1, 1]) for (const [a, b] of lines) for (let i = 0; i < n; i++) {
      const z = -long - over + i * s, l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l * 0.1, ny = -(b[0] - a[0]) / l * 0.1;
      const p = [[a[0], a[1]], [b[0], b[1]], [b[0] + nx, b[1] + ny], [a[0] + nx, a[1] + ny]].map(([x, y]) => [x * side, y]);
      m.ext({ pts: p, from: z + 0.004, to: z + s - 0.004, mat: roof() });
      m.ext({ pts: p.map(([x, y], q) => (q > 1 ? [x + nx * side * 0.35, y + ny * 0.35] : [x, y])), from: z - 0.025, to: z + 0.025, mat: roof() }); // standing seam
    }
    for (const end of [-1, 1]) for (const side of [-1, 1]) for (const [a, b] of lines) { const z = end > 0 ? [long + over, long + over + 0.05] : [-long - over - 0.05, -long - over]; m.ext({ pts: [[a[0], a[1] - 0.16], [b[0], b[1] - 0.16], [b[0], b[1] + 0.13], [a[0], a[1] + 0.13]].map(([x, y]) => [x * side, y]), from: z[0], to: z[1], mat: trim }); }
    m.box({ x: [-0.18, 0.18], y: [ridge + 0.04, ridge + 0.14], z: [-long - over, long + over], bevel: 0.03, mat: M.dark });
  });
  m.part('cupola', () => {
    m.box({ x: [-0.7, 0.7], y: [ridge - 0.25, ridge + 0.95], z: [-0.7, 0.7], mat: trim });
    for (const q of [0, 90, 180, 270]) m.move(turnY(q), () => { for (let i = 0; i < 5; i++) m.box({ x: [-0.45, 0.45], y: [ridge + 0.24 + i * 0.13, ridge + 0.3 + i * 0.13], z: [0.7, 0.73], mat: M.dark }); });
    for (const q of [0, 90, 180, 270]) m.move(turnY(q), () => m.keep({ mat: roof(), faces: [{ kind: 'cap', holes: [], n: m.dir(unit([0, 0.95, 0.75])), p: [[-0.95, ridge + 0.92, 0.95], [0.95, ridge + 0.92, 0.95], [0, ridge + 1.68, 0]].map(p => m.point(p)) }] }));
    m.rod([0, ridge + 1.6, 0], [0, ridge + 2.5, 0], 0.025, M.dark, { n: 8 });
  });
  m.part('vane', () => { // turns with the wind
    const y = ridge + 2.35, z = [-0.012, 0.012], v = (pts) => m.ext({ pts: pts.map(([a, b]) => [a, b + y]), from: z[0], to: z[1], mat: { color: '#b58a3c', metal: 1, gloss: 0.6 } });
    v([[-0.75, -0.02], [0.7, -0.02], [0.7, 0.02], [-0.75, 0.02]]); v([[-0.95, 0], [-0.7, -0.1], [-0.7, 0.1]]); v([[0.45, 0], [0.75, 0.16], [0.75, -0.16]]);
    v(smooth([[-0.36, 0.42], [-0.3, 0.5], [-0.24, 0.6], [-0.18, 0.5], [-0.1, 0.34], [0.08, 0.3], [0.2, 0.48], [0.34, 0.6], [0.4, 0.44], [0.32, 0.26], [0.18, 0.1], [0.04, 0.05], [-0.12, 0.08], [-0.24, 0.24]], 40, true));
  });
  m.part('inside', () => {
    for (const x of [-2.3, 2.3]) for (const z of [-6, -2, 2, 6]) { m.box({ x: [x - 0.11, x + 0.11], y: [0, 3.55], z: [z - 0.11, z + 0.11], mat: inner() }); for (const s of [-1, 1]) m.move(at(x, 3.05).multiply(turnY(s * 90)), () => m.move(at(0.34, 0.1, 0, 45), () => m.box({ x: [-0.5, 0.5], y: [-0.06, 0.06], z: [-0.06, 0.06], mat: inner() }))); }
    for (const x of [-2.3, 2.3]) m.box({ x: [x - 0.12, x + 0.12], y: [3.5, 3.75], z: [-long + 0.1, long - 0.1], mat: inner() });
    for (const z of [-6, -2, 2, 6]) m.box({ x: [-w + 0.42, w - 0.42], y: [3.75, 3.95], z: [z - 0.1, z + 0.1], mat: inner() });
    for (const s of [-1, 1]) for (let i = 0; i < 20; i++) { const z = -long + 0.1 + i * 0.735; m.box({ x: s > 0 ? [2.0, w - 0.55] : [-w + 0.55, -2.0], y: [3.95, 4.02], z: [z, z + 0.72], mat: inner() }); } // lofts either side
    for (const s of [-1, 1]) for (const [a, b] of [[-4.6, -2.1], [-1.9, -0.95], [0.95, 1.9], [2.1, 4.6]]) for (const y of [0.35, 0.8, 1.25]) m.box({ x: [s * 2.3 - 0.03, s * 2.3 + 0.03], y: [y, y + 0.17], z: [a, b], mat: inner() }); // stalls
    for (const s of [-1, 1]) for (const z of [-2, 2]) for (const y of [0.35, 0.8, 1.25]) m.box({ x: s > 0 ? [2.4, w - 0.1] : [-w + 0.1, -2.4], y: [y, y + 0.17], z: [z - 0.03, z + 0.03], mat: inner() });
    m.rod([0, 3.75, 0], [0, 3.0, 0], 0.012, M.black, { n: 6 });
    for (const z of [long + 0.2, -long - 0.2]) { m.rod([0, 3.75, z], [0, 3.75, z + Math.sign(z) * 0.3], 0.02, M.black, { n: 6 }); lantern(m, 0, 3.62, z + Math.sign(z) * 0.3, 0.8); }
    lantern(m, 0, 3.0, 0, 1);
  });
  return m;
}
function lantern(m, x, y, z, s) {
  m.move(at(x, y - 0.42 * s, z), () => {
    m.lathe({ line: [[0.1, 0], [0.12, 0.03], [0.09, 0.05]].map(p => p.map(v => v * s)), mat: M.black, n: 12 });
    m.lathe({ line: [[0.075, 0.05], [0.1, 0.13], [0.075, 0.24]].map(p => p.map(v => v * s)), mat: { color: '#ffd487', glow: 2, gloss: 0.8, flame: true }, n: 12 });
    m.lathe({ line: [[0.11, 0.24], [0.1, 0.28], [0.03, 0.36], [0.02, 0.42]].map(p => p.map(v => v * s)), mat: M.black, n: 12 });
  });
}

/** One length of post and rail, 2.5 m, along x. */
export function fence() {
  const m = new Model(), rnd = dice(3), wood = boards('#8a7458', rnd);
  m.move(at(-1.25, 0), () => m.box({ x: [-0.07, 0.07], y: [-0.4, 1.25], z: [-0.07, 0.07], bevel: 0.02, mat: wood() }));
  for (const [y, t] of [[0.35, 0.4], [0.72, -0.5], [1.07, 0.3]]) m.move(at(0, y, 0, t), () => m.box({ x: [-1.27, 1.27], y: [-0.065, 0.065], z: [0.07, 0.115], bevel: 0.012, mat: wood() }));
  return m;
}

/** A round bale lying on its side, 1.3 m across. */
export function bale() {
  const m = new Model(), a = linear('#a8823c'), b = linear('#d4b061');
  m.move(at(0, 0.66, -0.6).multiply(turnX(90)), () => turned(m, [[0.02, 0], ...[0.1, 0.18, 0.26, 0.34, 0.42, 0.5].map(r => [r, 0.004]), [0.6, 0.02], [0.65, 0.07], ...Array.from({ length: 11 }, (_, i) => [0.667 + 0.006 * (i % 2), 0.12 + i * 0.096]), [0.65, 1.13], [0.6, 1.18], ...[0.5, 0.42, 0.34, 0.26, 0.18, 0.1].map(r => [r, 1.196]), [0.02, 1.2]], { n: 44, k: (q, y) => 1 + 0.006 * Math.sin(q * 13 + y * 7), mat: { color: '#c49b4a', gloss: 0.08, skin: ([x, y, z]) => { const r = Math.hypot(x, y - 0.66), end = Math.abs(z) > 0.56; return mix(a, b, end ? 0.45 + 0.4 * Math.sin(r * 39 + Math.atan2(y - 0.66, x)) + 0.25 * Math.sin(Math.atan2(y - 0.66, x) * 17 + r * 30) : 0.45 + 0.4 * Math.sin(z * 32.7) + 0.3 * Math.sin(Math.atan2(y - 0.66, x) * 14 + z * 9)); } } }));
  return m;
}
/** Small square bales in a stack, for the barn. */
export function stack() {
  const m = new Model(), rnd = dice(5);
  for (const [x, y, z, t] of [[-0.55, 0, 0, 2], [0.5, 0, 0.05, -3], [0, 0, -0.55, 1], [-0.1, 0.42, -0.1, 24], [0.75, 0, -0.6, 88]]) m.move(at(x, y, z).multiply(turnY(t)), () => { const c = ['#b8934a', '#c9a557', '#a9853f'][Math.floor(rnd() * 3)]; m.box({ x: [-0.5, 0.5], y: [0, 0.4], z: [-0.24, 0.24], bevel: 0.04, mat: { color: c, gloss: 0.06, skin: ((q) => (p) => q.map(v => v * (0.75 + 0.3 * Math.sin(p[0] * 31 + p[2] * 27 + p[1] * 50))))(linear(c)) } }); for (const q of [-0.22, 0.22]) m.box({ x: [q - 0.012, q + 0.012], y: [-0.004, 0.405], z: [-0.246, 0.246], mat: paint('#7a4a2a', 0.2) }); });
  return m;
}

/** A hen house on legs with a ramp. Its door faces +z. */
export function coop() {
  const m = new Model(), rnd = dice(9), wall = boards('#4b7f86', rnd), roof = boards('#6a3a2a', rnd), trim = paint('#e8e4da', 0.25), wood = boards('#8a7458', rnd);
  for (const x of [-0.95, 0.95]) for (const z of [-0.6, 0.6]) m.box({ x: [x - 0.05, x + 0.05], y: [0, 0.6], z: [z - 0.05, z + 0.05], mat: wood() });
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) { const x = -1.08 + i * 0.18, door = s > 0 && (i === 5 || i === 6); m.ext({ pts: [[x, door ? 1.2 : 0.5], [x + 0.172, door ? 1.2 : 0.5], [x + 0.172, 1.62], [x, 1.62]], from: s > 0 ? 0.68 : -0.72, to: s > 0 ? 0.72 : -0.68, mat: wall() }); }
  for (let i = 0; i < 8; i++) for (const s of [-1, 1]) { const z = -0.72 + i * 0.18; m.ext({ axis: 'x', pts: [[-z, 0.5], [-z - 0.172, 0.5], [-z - 0.172, 1.62 + 0.7 * (1 - Math.abs(z + 0.172) / 0.8)], [-z, 1.62 + 0.7 * (1 - Math.abs(z) / 0.8)]], from: s > 0 ? 1.04 : -1.08, to: s > 0 ? 1.08 : -1.04, mat: wall() }); }
  m.box({ x: [-1.06, 1.06], y: [0.5, 0.55], z: [-0.7, 0.7], mat: wood() });
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const u = i / 6, z0 = s * 0.98 * (1 - u), z1 = s * 0.98 * (1 - u - 1 / 6) - s * 0.03, y0 = 1.5 + 0.86 * u, y1 = 1.5 + 0.86 * (u + 1 / 6) + 0.03; m.ext({ axis: 'x', pts: [[-z0, y0], [-z1, y1], [-z1, y1 + 0.05], [-z0, y0 + 0.05]], from: -1.25, to: 1.25, mat: roof() }); }
  m.box({ x: [-0.22, -0.18], y: [0.55, 1.24], z: [0.72, 0.75], mat: trim }); m.box({ x: [0.18, 0.22], y: [0.55, 1.24], z: [0.72, 0.75], mat: trim }); m.box({ x: [-0.22, 0.22], y: [1.2, 1.25], z: [0.72, 0.75], mat: trim });
  m.box({ x: [0.55, 0.85], y: [1.0, 1.3], z: [0.72, 0.73], mat: glass }); 
  m.move(at(0, 0.55, 0.72).multiply(turnX(27)), () => { m.box({ x: [-0.2, 0.2], y: [-0.04, 0], z: [0, 1.2], mat: wood() }); for (let i = 1; i < 7; i++) m.box({ x: [-0.18, 0.18], y: [0, 0.025], z: [i * 0.16, i * 0.16 + 0.03], mat: wood() }); });
  return m;
}

/** A wind pump on a lattice tower. The `wheel` part turns about z at [0, 8, 0.45]. */
export function windpump() {
  const m = new Model(), steel = { color: '#a9b0b8', metal: 0.7, gloss: 0.5 }, red = paint('#a8261f', 0.4);
  m.part('tower', () => {
    const P = (y, i) => { const r = 1.15 - 0.95 * (y / 7.8), a = (i + 0.5) * Math.PI / 2; return [r * Math.SQRT2 * Math.cos(a) * 0.8, y, r * Math.SQRT2 * Math.sin(a) * 0.8]; };
    for (let i = 0; i < 4; i++) { m.rod(P(-0.3, i), P(7.8, i), 0.045, steel, { n: 6 }); for (const [a, b] of [[0, 2], [2, 4], [4, 6], [6, 7.6]]) { m.rod(P(a, i), P(b, i + 1), 0.018, steel, { n: 5 }); m.rod(P(b, i), P(b, i + 1), 0.022, steel, { n: 5 }); } }
    m.rod([0, 0, 0], [0, 7.9, 0], 0.03, steel, { n: 6 });
    m.box({ x: [-0.14, 0.14], y: [7.78, 8.14], z: [-0.25, 0.34], bevel: 0.05, mat: red });
    m.rod([0, 8, -0.2], [0, 8, -1.5], 0.03, steel, { n: 6 }); m.ext({ axis: 'x', pts: [[1.2, 7.8], [2.4, 7.45], [2.4, 8.55], [1.2, 8.2]], from: -0.012, to: 0.012, mat: red });
  });
  m.part('wheel', () => {
    m.move(at(0, 8, 0.45), () => {
      m.rod([0, 0, -0.12], [0, 0, 0.1], 0.1, red, { n: 12 });
      for (const r of [0.62, 1.42]) for (let i = 0; i < 18; i++) { const a = (i / 18) * 2 * Math.PI, b = ((i + 1) / 18) * 2 * Math.PI; m.rod([r * Math.cos(a), r * Math.sin(a), 0], [r * Math.cos(b), r * Math.sin(b), 0], 0.014, steel, { n: 4 }); }
      for (let i = 0; i < 18; i++) m.move(at(0, 0, 0, i * 20), () => { if (i % 3 === 0) m.rod([0, 0, 0], [1.42, 0, 0], 0.014, steel, { n: 4 }); m.keep({ mat: i % 6 ? steel : red, sheet: true, faces: [{ kind: 'cap', holes: [], n: m.dir(unit([0, 0.5, 1])), p: [[0.5, -0.05, 0.05], [1.6, -0.17, 0.12], [1.6, 0.19, -0.07], [0.5, 0.07, -0.02]].map(p => m.point(p)) }] }); });
    });
  });
  return m;
}

/** A stone water trough. */
export function trough() {
  const m = new Model(), c = linear('#7d7f80'), stone = { color: '#7d7f80', gloss: 0.12, skin: (p) => c.map(v => v * (0.85 + 0.2 * Math.sin(p[0] * 9 + Math.sin(p[1] * 17) + p[2] * 13))) };
  for (const s of [-1, 1]) { m.box({ x: [-1.1, 1.1], y: [0, 0.55], z: s > 0 ? [0.27, 0.38] : [-0.38, -0.27], bevel: 0.03, mat: stone }); m.box({ x: s > 0 ? [1.0, 1.1] : [-1.1, -1.0], y: [0, 0.55], z: [-0.27, 0.27], mat: stone }); }
  m.box({ x: [-1, 1], y: [0, 0.44], z: [-0.27, 0.27], mat: { color: '#1c3a4a', gloss: 1 } });
  return m;
}

/** Trees in leaf. `kind`: 'broad', 'tall' or 'fruit'. Leaves carry the leaf mark, so the wind moves them. */
export function tree(kind = 'broad') {
  const m = new Model(), rnd = dice({ broad: 11, tall: 23, fruit: 31 }[kind]), bark = linear('#4f3a26'), pale = linear('#76593b');
  const H = { broad: 2.0, tall: 3.4, fruit: 1.2 }[kind], B = {
    broad: [[0, 4.2, 0, 1.6], [-1.35, 3.5, 0.3, 1.15], [1.35, 3.6, -0.2, 1.2], [-0.5, 5.0, -0.3, 1.15], [0.65, 4.9, 0.35, 1.15], [0.2, 3.5, 1.35, 1.1], [-0.2, 3.5, -1.35, 1.1], [-1.1, 4.3, -0.9, 0.95], [1.1, 4.2, 0.95, 0.95]],
    tall: [[0, 4.2, 0, 1.15], [0.35, 5.3, 0.2, 1.15], [-0.35, 6.2, -0.1, 1.1], [0.15, 7.2, 0.1, 0.95], [0, 8.1, 0, 0.7], [-0.6, 4.8, 0.45, 0.8], [0.6, 6.2, -0.45, 0.75]],
    fruit: [[0, 2.5, 0, 1.1], [-0.8, 2.2, 0.3, 0.8], [0.85, 2.25, -0.2, 0.8], [0.1, 2.1, 0.85, 0.75], [-0.1, 2.15, -0.85, 0.75], [0, 3.1, 0, 0.8]],
  }[kind], green = { broad: ['#3f6f1c', '#4d8226', '#335f18'], tall: ['#4a7a2c', '#5c8c34', '#3c6a24'], fruit: ['#4c7d26', '#5f9132', '#3e6d1e'] }[kind];
  const wood = { color: '#4f3a26', gloss: 0.05, skin: ([x, y, z]) => mix(bark, pale, 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 11 + Math.sin(y * 5) * 1.5)) }, k = { broad: 1, tall: 0.75, fruit: 0.55 }[kind];
  turned(m, smooth([[0.6, -0.3], [0.44, 0.1], [0.31, 0.6], [0.26, H * 0.8], [0.2, H * 1.5], [0.08, H * 2.1]].map(([r, y]) => [r * k, y]), 12), { n: 14, k: (a, y) => 1 + (0.18 * Math.max(0, 0.6 - y) + 0.03) * Math.sin(5 * a), mat: wood });
  for (let i = 1; i < Math.min(6, B.length); i++) { const [x, y, z] = B[i]; tube(m, smooth([[0, H * 0.75, 0], [x * 0.35, (H + y) * 0.46, z * 0.35], [x * 0.85, y, z * 0.85]], 5), (t) => (0.13 - 0.08 * t) * k, wood, { n: 6, ends: false }); }
  B.forEach(([x, y, z, r], i) => {
    const dark = linear(green[2]), g = (0.85 + 0.3 * rnd());
    oval(m, [x, y, z], [r * 0.93, r * 0.8, r * 0.93], { color: green[2], gloss: 0.05, skin: ([, q]) => dark.map(v => v * g * (0.5 + 0.35 * Math.max(0, (q - y) / r + 0.5))) }, { n: 16, rows: 9, leaf: true, shape: (p) => { const q = 1 + 0.12 * Math.sin(p[0] * 5 + i) * Math.sin(p[1] * 6 + p[2] * 4); return [x + (p[0] - x) * q, y + (p[1] - y) * q, z + (p[2] - z) * q]; } });
    const sets = green.map(() => []), count = Math.round((kind === 'fruit' ? 260 : 250) * r * r);
    for (let q = 0; q < count; q++) {
      const v = 1 - (2 * (q + 0.5)) / count, s = Math.sqrt(1 - v * v), a = q * 2.39996 + rnd() * 0.5, d = [s * Math.cos(a), v, s * Math.sin(a)], R = r * (0.93 + 0.2 * rnd());
      const n = unit([d[0] + rnd() * 0.8 - 0.4, d[1] + rnd() * 0.8 - 0.1, d[2] + rnd() * 0.8 - 0.4]), c = [x + d[0] * R, y + d[1] * R * 0.87, z + d[2] * R], u = unit(cross(n, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), w = cross(n, u), L = (0.145 + 0.07 * rnd()) * (kind === 'fruit' ? 0.8 : 1);
      sets[Math.floor(rnd() * 3)].push({ kind: 'cap', holes: [], n: unit(add(d, n, 0.35)), p: [[-1, 0], [0, 0.5], [1, 0], [0, -0.5]].map(([e, f]) => add(add(c, u, e * L), w, f * L)) });
    }
    sets.forEach((faces, q) => { const c = linear(green[q]).map(v => v * 1.15); if (faces.length) m.keep({ faces, sheet: true, leaf: true, mat: { color: green[q], gloss: 0.22, skin: (p) => c.map((v, j) => v * (0.8 + 0.35 * Math.max(0, Math.min(1, (p[1] - y) / r * 0.5 + 0.5))) * (j ? 1 : 1.1)) } }); });
  });
  if (kind === 'fruit') for (let i = 0; i < 34; i++) { const [x, y, z, r] = B[i % B.length], a = i * 2.4, e = -0.5 + rnd() * 1.1; m.ball({ at: [x + r * 1.03 * Math.cos(e) * Math.cos(a), y + r * 0.85 * Math.sin(e), z + r * 1.03 * Math.cos(e) * Math.sin(a)], r: 0.075, mat: paint('#b01c14', 0.6), leaf: true }); }
  return m;
}
/** A tree for far away. */
export function farTree() {
  const m = new Model(), g = linear('#33581c');
  m.rod([0, -0.4, 0], [0, 2.6, 0], 0.22, paint('#4a3826', 0.05), { n: 5 });
  for (const [x, y, z, r] of [[0, 4.0, 0, 1.9], [-0.9, 3.3, 0.6, 1.3], [1, 3.4, -0.5, 1.3], [0.1, 5.3, 0.1, 1.25]]) oval(m, [x, y, z], [r, r * 0.88, r], { color: '#33581c', gloss: 0.04, skin: (p) => g.map(v => v * (0.75 + 0.6 * Math.max(0, (p[1] - 2.5) / 3.5) + 0.2 * Math.sin(p[0] * 9) * Math.sin(p[1] * 8 + p[2] * 7))) }, { n: 12, rows: 7, leaf: true, shape: (p) => { const q = 1 + 0.13 * Math.sin(p[0] * 5 + x) * Math.sin(p[1] * 5 + p[2] * 4); return [x + (p[0] - x) * q, y + (p[1] - y) * q, z + (p[2] - z) * q]; } });
  return m;
}
export function stone() {
  const m = new Model(), c = linear('#7b7a76');
  oval(m, [0, 0.12, 0], [0.5, 0.32, 0.4], { color: '#7b7a76', gloss: 0.12, skin: (p) => c.map(v => v * (0.85 + 0.25 * Math.sin(p[0] * 13 + p[2] * 9) * Math.sin(p[1] * 17))) }, { n: 14, rows: 8, shape: (p) => { const q = 1 + 0.14 * Math.sin(p[0] * 6 + 1) * Math.sin(p[2] * 7 + p[1] * 5); return p.map((v) => v * q); } });
  return m;
}
/** Reeds at the pond's edge: blades and brown heads. */
export function reeds() {
  const m = new Model(), rnd = dice(4), g = paint('#5b7a2c', 0.25);
  for (let i = 0; i < 22; i++) { const a = rnd() * 6.28, r = 0.5 * Math.sqrt(rnd()), x = r * Math.cos(a), z = r * Math.sin(a), h = 0.9 + 0.8 * rnd(), l = (rnd() - 0.5) * 0.5, q = rnd() * 6.28, w = 0.022, c = Math.cos(q) * w, s = Math.sin(q) * w; m.keep({ mat: g, sheet: true, leaf: true, faces: [{ kind: 'cap', holes: [], n: unit([Math.sin(q), 0.3, -Math.cos(q)]), p: [[x - c, 0, z - s], [x + c, 0, z + s], [x + l * 0.4 + c * 0.8, h * 0.6, z + s * 0.8 + l * 0.2], [x + l, h, z + l * 0.5], [x + l * 0.4 - c * 0.8, h * 0.6, z - s * 0.8 + l * 0.2]] }] }); if (i % 4 === 0) { m.rod([x, 0, z], [x, h + 0.25, z], 0.008, g, { n: 4, leaf: true }); m.rod([x, h, z], [x, h + 0.2, z], 0.028, paint('#5a3418', 0.1), { n: 7, leaf: true }); } }
  return m;
}
