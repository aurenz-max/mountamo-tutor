/**
 * A backhoe loader: a wide bucket on arms in front, a digging arm behind, and two legs that hold it steady. Metres; it faces left.
 * Sizes of a common one (Cat 420): wheelbase 2.2, tyres 0.97 and 1.32 high, cab 2.8 high, front bucket 2.4 wide.
 */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { EARTH, dice, glassDark, heap, line, lump, pin, ram, through, vents } from '../../kit/parts.mjs';
import { axle, engine, gearbox, hoses, pump, shaft, without } from '../../kit/workings.mjs';

export const view = { from: [-9.4, 5.3, 13.6], to: [1.5, 1.45, 0], fov: 30, size: 1000 };
const D = Math.PI / 180, yellow = M.digger, rim = paint('#e6e9ee', 0.5, 0.3);
const turn = (deg, x, y) => [x * Math.cos(deg * D) - y * Math.sin(deg * D), x * Math.sin(deg * D) + y * Math.cos(deg * D)];

/** The back arm digs, lifts and tips; then the front bucket lifts, tips and comes down. The legs stay down. */
const REST = { boom: 50, stick: -52, bucket: -158, lift: -24, tilt: 0 };
const work = (t) => ({
  boom: through(t, [[0.02, 50], [0.12, 31], [0.25, 35], [0.38, 54], [0.52, 54], [0.62, 50]]),
  stick: through(t, [[0.02, -52], [0.12, -46], [0.26, -76], [0.4, -38], [0.52, -38], [0.62, -52]]),
  bucket: through(t, [[0.02, -158], [0.12, -78], [0.27, -160], [0.4, -160], [0.48, -28], [0.53, -28], [0.63, -158]]),
  lift: through(t, [[0.62, -24], [0.78, 34], [0.85, 34], [0.98, -24]]),
  tilt: through(t, [[0.61, 0], [0.67, 36], [0.77, 36], [0.83, -44], [0.86, -44], [0.95, 0]]),
});
export const motion = { seconds: 14, frames: 64, turn: 21, slip: 3, build: (t) => { const m = build(work(t)); m.time = t; load(m, t); return digsInFront(m); } };

const FOOT = [2.2, 0.75], BOOM = 2.8, STICK = 1.75, LIFT = [-0.12, 1.35], REACH = 2.5, W = 1.2;
const tipOf = (p) => { const q = turn(p.boom, BOOM, 0); return [FOOT[0] + q[0], FOOT[1] + q[1]]; };
const onStick = (p, x, y) => { const a = tipOf(p), q = turn(p.stick, x, y); return [a[0] + q[0], a[1] + q[1]]; };
const onBoom = (p, x, y) => { const q = turn(p.boom, x, y); return [FOOT[0] + q[0], FOOT[1] + q[1]]; };
const onBucket = (p, x, y) => { const a = onStick(p, STICK, 0), q = turn(p.bucket, x, y); return [a[0] + q[0], a[1] + q[1]]; };
/** On a front arm: x runs forward along it, y is up. */
const onLift = (p, x, y) => { const q = turn(p.lift, x, y); return [LIFT[0] - q[0], LIFT[1] + q[1]]; };

export function build(pose = REST) {
  const m = new Model();
  for (const s of [-1, 1]) {
    tyre(m, { x: 1.1, r: 0.66, z: s > 0 ? 0.7 : -1.16, w: 0.46, side: s, lugs: 18 });
    tyre(m, { x: -1.1, r: 0.485, z: s > 0 ? 0.7 : -1.02, w: 0.32, side: s, lugs: 18 });
  }
  body(m);
  cab(m);
  front(m, pose);
  legs(m);
  back(m, pose);
  m.part('heap', () => heap(m, { x: 5.6, rx: 0.95, rz: 1.1, h: 0.62, mats: EARTH, count: 48, size: 0.14 }));
  if (pose === REST) m.part('load', () => { const rnd = dice(41); for (let i = 0; i < 15; i++) { const [x, y, z, r] = clod(rnd); lump(m, [...onBucket(pose, x, y), z], r, i, EARTH, -pose.bucket); } });
  return digsInFront(m);
}
/** The bucket goes into the near side of the heap, so it and its earth are painted over the heap, never half behind it. */
function digsInFront(m) {
  for (const s of m.solids) {
    if (s.part === 'heap' && !s.tag) s.tag = 'clod';
    if (['back-bucket', 'load'].includes(s.part)) s.over = [...new Set([s.over ?? [], 'mound', 'clod'].flat())];
  }
  return m;
}

/** A lump's place in the back bucket. */
const clod = (rnd) => { const u = rnd(), x = 0.13 + u * 0.62; return [x, -0.26 * Math.sin(u * 2.7 + 0.2) + rnd() * 0.27, (rnd() - 0.5) * 0.42, 0.075 + rnd() * 0.06]; };
function load(m, t) {
  const now = work(t), rnd = dice(41);
  m.part('load', () => {
    for (let i = 0; i < 15; i++) {
      const [x, y, z, r] = clod(rnd), go = 0.435 + (0.75 - x) * 0.03 + rnd() * 0.015, land = go + 0.07, to = [5.6 + (rnd() - 0.5) * 1.1, 0.3 + rnd() * 0.3];
      let p = onBucket(now, x, y), spin = -now.bucket;
      if (t > go) { const f = Math.min(1, (t - go) / (land - go)), was = work(go), q = onBucket(was, x, y); p = [q[0] + (to[0] - q[0]) * f, q[1] + (to[1] - q[1]) * f * f]; spin = f * 200 - was.bucket; }
      lump(m, [...p, z], r, i, EARTH, spin, { loose: true, when: [0.21, land - 0.004] });
    }
  });
}

/** A field tyre with bars that bite the soil. */
function tyre(m, { x, r, z, w, side, lugs }) {
  m.part('wheels', () => m.move(at(x, r), () => {
    const tag = `tyre${x}${side}`, f = z + w;
    m.ext({ pts: circle(r - 0.04, 48), from: z, to: z + w, bevel: 0.06, mat: M.rubber, crease: 60, tag });
    for (let i = 0; i < lugs; i++) m.move(at(0, 0, 0, (i * 360) / lugs), () => m.ext({ pts: [[r - 0.08, -0.045], [r, -0.03], [r, 0.03], [r - 0.08, 0.045]], from: z + 0.03, to: z + w - 0.01, bevel: 0.012, mat: M.rubber, noShadow: true, tag }));
    if (side < 0) return;
    m.ext({ pts: circle(r * 0.6, 44), from: f, to: f + 0.015, bevel: 0.008, mat: rim });
    m.ext({ pts: circle(r * 0.49, 40), from: f + 0.015, to: f + 0.02, mat: M.dark });
    m.ext({ pts: circle(r * 0.43, 40), from: f + 0.02, to: f + 0.035, bevel: 0.012, mat: rim });
    m.ext({ pts: circle(r * 0.17, 28), from: f + 0.035, to: f + 0.08, bevel: 0.02, mat: M.frame });
    for (let i = 0; i < 8; i++) { const a = (i / 8) * 2 * Math.PI; m.ext({ pts: circle(r * 0.035, 10, r * 0.3 * Math.cos(a), r * 0.3 * Math.sin(a)), from: f + 0.035, to: f + 0.038, mat: M.gap }); }
  }));
}

function body(m) {
  m.part('frame', () => {
    m.box({ x: [-1.75, 1.8], y: [0.52, 0.86], z: [-0.36, 0.36], bevel: 0.04, mat: M.frame });
    m.rod([-1.1, 0.485, -0.7], [-1.1, 0.485, 0.7], 0.09, M.frame, { n: 20 });
    m.rod([1.1, 0.66, -0.7], [1.1, 0.66, 0.7], 0.13, M.frame, { n: 24 });
    for (let i = 0; i < 2; i++) m.box({ x: [-0.12, 0.3], y: [0.42 + i * 0.28, 0.47 + i * 0.28], z: [0.62, 0.98], bevel: 0.012, mat: M.steel });
    for (const x of [-0.12, 0.27]) m.box({ x: [x, x + 0.03], y: [0.42, 1.0], z: [0.58, 0.62], mat: M.frame });
  });
  m.part('hood', () => {
    m.ext({ pts: round([[-1.86, 0.88], [-0.2, 0.88], [-0.2, 1.66], [-1.5, 1.5], [-1.86, 1.34]], [0.05, 0, 0, 0.2, 0.14]), from: -0.36, to: 0.36, bevel: 0.06, mat: yellow, crease: 20, tag: 'hood' });
    vents(m, -1.62, 1.0, -1.12, 1.32, 0.36, 5); line(m, [[-1.02, 0.92], [-1.02, 1.52]], 0.36);
    m.ext({ pts: round(rect(-0.26, 0.94, 0.26, 1.28), 0.04), axis: 'x', from: -1.88, to: -1.86, bevel: 0.008, mat: M.black, on: 'hood' });
    for (const z of [-0.17, 0.17]) m.rod([-1.8, 1.41, z], [-1.89, 1.39, z], 0.055, M.lamp, { n: 20, bevel: 0.008, on: 'hood' });
    m.rod([-0.62, 1.55, -0.2], [-0.62, 2.2, -0.2], 0.045, M.dark, { n: 18 });
  });
}

function cab(m) {
  const w = 0.7, y0 = 0.95, y1 = 2.68;
  m.part('cab', () => {
    m.ext({ pts: round([[-0.18, y0], [0.42, y0], [0.62, 1.42], [1.72, 1.42], [1.64, y1], [0.02, y1]], [0.04, 0.06, 0.12, 0.05, 0.08, 0.08]), from: -w, to: w, bevel: 0.04, mat: M.black, convex: false, tag: 'cab' });
    for (const q of [[[-0.1, 1.16], [0.36, 1.16], [0.56, 1.5], [0.72, 1.5], [0.72, 2.56], [0.08, 2.56]], [[0.82, 1.56], [1.62, 1.56], [1.55, 2.56], [0.82, 2.56]]]) m.ext({ pts: round(q, 0.05), from: w, to: w + 0.008, mat: glassDark, convex: false, on: 'cab' });
    m.move(at(-0.18, y0, 0, Math.atan2(y1 - y0, 0.2) / D - 90), () => m.ext({ pts: round(rect(-0.6, 0.76, 0.6, 1.64), 0.06), axis: 'x', from: -0.012, to: -0.003, mat: glassDark, on: 'cab' }));
    m.box({ x: [0.62, 0.68], y: [1.72, 1.76], z: [w + 0.008, w + 0.04], bevel: 0.01, mat: M.chrome, on: 'cab' });
    m.ext({ pts: round(rect(-0.14, -0.8, 1.8, 0.8), 0.12), axis: 'y', from: y1, to: y1 + 0.12, bevel: 0.04, mat: yellow });
    m.rod([1.5, y1 + 0.12, 0.45], [1.5, y1 + 0.28, 0.45], 0.055, M.amber, { bevel: 0.02 });
    for (const z of [-0.55, 0.55]) m.rod([-0.1, y1 + 0.18, z], [-0.19, y1 + 0.18, z], 0.07, M.lamp, { bevel: 0.012 });
  });
  // Two halves, as on the tractor: the child sees the top of the front half and the underside of the back half.
  m.part('fenders', () => {
    for (const [a, b, side] of [[-1.14, -0.72, -1], [0.72, 1.16, 1]]) for (const [q0, q1, near] of [[90, 150, true], [24, 90, false]]) {
      const arc = (r) => Array.from({ length: 9 }, (_, i) => { const q = (q0 + (i * (q1 - q0)) / 8) * D; return [1.1 + r * Math.cos(q), 0.66 + r * Math.sin(q)]; });
      m.ext({ pts: [...arc(0.8), ...arc(0.75).reverse()], from: a, to: b, mat: yellow, convex: false, crease: 40, ...(near && side > 0 && { over: 'tyre1.11' }) });
    }
  });
}

function front(m, p) {
  const A = (x, y) => onLift(p, x, y), end = A(REACH, 0), K = (x, y) => { const q = turn(-p.tilt, x, y); return [end[0] + q[0], end[1] + q[1]]; };
  m.part('front-arms', () => {
    // The arms bend down in front of the hood, over the front wheels.
    for (const z of [-0.6, 0.48]) {
      m.ext({ pts: round([[-0.12, -0.1], [1.35, 0.06], [1.75, 0.02], [REACH + 0.09, -0.09], [REACH + 0.09, 0.09], [1.95, 0.27], [1.4, 0.31], [-0.12, 0.12]], [0.1, 0.4, 0.4, 0.08, 0.08, 0.3, 0.4, 0.1]).map(q => A(...q)), from: z, to: z + 0.12, bevel: 0.022, mat: yellow, convex: false, crease: 24 });
      ram(m, [-0.42, 0.78], A(1.2, 0.02), z > 0 ? 0.42 : -0.42, 0.05, 0.72, M.graphite);
      ram(m, A(1.35, 0.36), K(0.07, 0.42), z > 0 ? 0.54 : -0.54, 0.045, 0.7, M.graphite);
    }
    m.rod([...A(1.95, 0.12), -0.48], [...A(1.95, 0.12), 0.48], 0.07, yellow, { n: 20 });
    m.move(at(...LIFT), () => pin(m, 0, 0, 0.07, 0.6));
  });
  m.part('front-bucket', () => m.move(at(...end, 0, -p.tilt), () => {
    // The bucket's back wall stands clear of the arms' ends; two pairs of ears join them.
    const side = round([[-0.14, 0.55], [-0.14, -0.04], [-0.32, -0.31], [-1.1, -0.31], [-0.74, 0.25], [-0.36, 0.55]], [0.02, 0.24, 0.2, 0.02, 0.15, 0.04]), shell = round([[-0.14, 0.55], [-0.14, -0.04], [-0.32, -0.31], [-1.1, -0.31], [-1.1, -0.26], [-0.34, -0.25], [-0.2, -0.02], [-0.2, 0.55]], [0, 0.24, 0.2, 0, 0, 0.16, 0.2, 0]);
    for (const z of [-0.66, 0.62]) m.ext({ pts: round([[-0.14, -0.08], [0.04, -0.09], [0.13, 0.4], [0.07, 0.5], [-0.14, 0.5]], [0, 0.08, 0.06, 0.05, 0]), from: z, to: z + 0.04, bevel: 0.01, mat: yellow });
    m.ext({ pts: side, from: -W, to: -W + 0.04, bevel: 0.01, mat: yellow });
    m.ext({ pts: shell, from: -W + 0.04, to: W - 0.04, mat: yellow, convex: false, crease: 40 });
    m.ext({ pts: side, from: W - 0.04, to: W, bevel: 0.01, mat: yellow });
    m.box({ x: [-1.22, -1.08], y: [-0.33, -0.295], z: [-W, W], bevel: 0.008, mat: M.worn });
    for (let i = 0; i < 6; i++) { const z = -W + 0.12 + i * ((2 * W - 0.24) / 5); m.ext({ pts: [[-1.33, -0.33], [-1.1, -0.345], [-1.1, -0.265]], from: z - 0.04, to: z + 0.04, bevel: 0.01, mat: M.worn }); }
  }));
}

/** The two legs, pushed down and out so that the machine cannot rock while it digs. */
function legs(m) {
  m.part('frame', () => {
    m.box({ x: [1.8, 2.06], y: [0.5, 0.98], z: [-0.95, 0.95], bevel: 0.03, mat: M.graphite });
    m.box({ x: [2.06, 2.14], y: [0.5, 1.36], z: [-0.24, 0.24], bevel: 0.02, mat: M.graphite });
  });
  m.part('legs', () => {
    for (const s of [-1, 1]) {
      const p = ([z, y]) => [-s * z, y];
      m.ext({ pts: round([[0.96, 0.96], [0.96, 0.72], [1.5, 0.1], [1.66, 0.1], [1.66, 0.22], [1.14, 0.96]], 0.03).map(p), axis: 'x', from: 1.94, to: 2.08, bevel: 0.02, mat: yellow, convex: false });
      m.rod([1.87, 1.42, s * 0.8], [1.87, 0.84, s * 1.3], 0.055, M.graphite, { n: 20, bevel: 0.012, ram: true, over: `leg${s}` });
      m.rod([1.87, 0.86, s * 1.28], [1.87, 0.42, s * 1.62], 0.03, M.chrome, { n: 16, ram: 'rod', tag: `leg${s}` });
      m.box({ x: [1.7, 2.18], y: [0.0, 0.08], z: s > 0 ? [1.36, 1.84] : [-1.84, -1.36], bevel: 0.02, mat: M.worn });
    }
  });
}

function back(m, p) {
  const B = (x, y) => onBoom(p, x, y), S = (x, y) => onStick(p, x, y), K = (x, y) => onBucket(p, x, y);
  m.part('frame', () => { for (const z of [-0.2, 0.14]) m.ext({ pts: round([[2.14, 0.52], [2.34, 0.56], [2.34, 0.92], [2.24, 1.42], [2.14, 1.42]], [0, 0.1, 0.1, 0.06, 0]), from: z, to: z + 0.06, bevel: 0.012, mat: M.graphite }); });
  m.part('boom', () => {
    m.move(at(...FOOT, 0, p.boom), () => {
      m.ext({ pts: round([[-0.1, -0.08], [0.1, -0.11], [0.8, 0.1], [1.4, 0.24], [2.5, -0.06], [2.5, 0.19], [1.6, 0.56], [1.1, 0.56], [0, 0.13], [-0.1, 0.08]], [0.06, 0.06, 0.6, 0.5, 0.02, 0.02, 0.25, 0.25, 0.06, 0.05], 8), from: -0.12, to: 0.12, bevel: 0.02, mat: yellow, convex: false, crease: 24, tag: 'boom' });
      m.paint({ p: [[0.3, 0.09], [1.1, 0.39], [1.5, 0.4], [2.6, 0.04]].map(q => [...q, 0.12]), n: [0, 0, 1], mat: M.diggerDark, width: 0.014 });
      for (const z of [-0.09, 0.05]) m.ext({ pts: round([[0.98, 0.52], [1.62, 0.52], [1.5, 0.72], [1.1, 0.72]], 0.05), from: z, to: z + 0.04, bevel: 0.008, mat: yellow });
      for (const z of [-0.145, 0.095]) m.ext({ pts: round([[2.32, 0], [2.74, -0.11], [2.9, -0.06], [2.9, 0.07], [2.74, 0.13], [2.32, 0.24]], [0.01, 0.06, 0.05, 0.05, 0.06, 0.01]), from: z, to: z + 0.05, bevel: 0.01, mat: yellow });
      pin(m, BOOM, 0, 0.07, 0.145);
    });
    pinAt(m, FOOT, 0.075, 0.2);
    ram(m, [FOOT[0] - 0.02, 1.34], B(1.14, 0.66), 0, 0.058, 0.72, M.graphite);
  });
  m.part('stick', () => {
    ram(m, B(1.5, 0.67), S(-0.42, 0.17), 0, 0.055, 0.86, M.graphite);
    m.move(at(...tipOf(p), 0, p.stick), () => {
      m.ext({ pts: round([[-0.5, 0.11], [-0.03, -0.15], [0.2, -0.15], [1.7, -0.08], [1.82, 0], [1.7, 0.08], [0.33, 0.26], [-0.42, 0.26], [-0.52, 0.2]], [0.05, 0.08, 0.15, 0.05, 0.06, 0.05, 0.2, 0.05, 0.05]), from: -0.09, to: 0.09, bevel: 0.016, mat: yellow });
      pin(m, -0.42, 0.17, 0.045, 0.09);
      for (const z of [-0.07, 0.03]) m.ext({ pts: round([[0.12, 0.24], [0.45, 0.23], [0.34, 0.38], [0.22, 0.38]], 0.04), from: z, to: z + 0.04, bevel: 0.008, mat: yellow });
    });
  });
  // The linkage: a rocker from the arm and a link to the bucket meet at the end of the bucket's ram.
  const p0 = S(1.45, 0), p1 = K(0.01, 0.25), dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.min(0.7, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0.004, 0.36 ** 2 - (d / 2) ** 2)), j = [p0[0] + dx / 2 - (dy / d) * h, p0[1] + dy / 2 + (dx / d) * h];
  const bar = (a, b, z) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); m.move(at(a[0], a[1], 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D), () => m.ext({ pts: round(rect(-0.042, -0.042, l + 0.042, 0.042), 0.041), from: z, to: z + 0.035, bevel: 0.008, mat: M.diggerDark })); };
  m.part('back-bucket', () => {
    ram(m, S(0.28, 0.33), j, 0, 0.045, 0.78, M.graphite);
    for (const z of [-0.145, 0.11]) bar(p0, j, z);
    for (const z of [-0.1, 0.065]) bar(j, p1, z);
    pinAt(m, j, 0.036, 0.145); pinAt(m, p0, 0.036, 0.145);
    m.move(at(...S(STICK, 0), 0, p.bucket), () => {
      const k = 0.58, V = 0.33, shell = round([[0.02, -0.12], [-0.02, 0.36], [0.35, 0.86], [0.95, 0.86], [1.38, 0.35], [1.52, -0.3]].map(q => q.map(v => v * k)), [0, 0.12, 0.2, 0.26, 0.35, 0], 8), inner = shell.map(([x, y]) => [x + (0.4 - x) * 0.06, y + (0.06 - y) * 0.06]);
      m.ext({ pts: shell, from: -V, to: -V + 0.03, bevel: 0.008, mat: M.diggerDark });
      m.ext({ pts: [...shell, ...[...inner].reverse()], from: -V + 0.03, to: V - 0.03, mat: yellow, convex: false, crease: 40 });
      m.ext({ pts: shell, from: V - 0.03, to: V, bevel: 0.008, mat: yellow });
      m.paint({ p: [[1.51, -0.29], [1.37, 0.34], [1.26, 0.3], [1.4, -0.27]].map(q => [q[0] * k, q[1] * k, V]), n: [0, 0, 1], mat: M.worn, opacity: 0.75 });
      for (const z of [-0.15, 0.115]) m.ext({ pts: round([[-0.12, -0.1], [0.2, -0.16], [0.45, 0.5], [0.3, 0.75], [-0.1, 0.5]].map(q => q.map(v => v * k)), 0.05), from: z, to: z + 0.035, bevel: 0.008, mat: yellow });
      pin(m, 0, 0, 0.05, 0.15);
      for (let i = 0; i < 4; i++) { const z = -0.27 + i * 0.18; m.ext({ pts: [[1.36, -0.02], [1.5, -0.08], [1.64, -0.56], [1.59, -0.57], [1.42, -0.26]].map(q => q.map(v => v * k)), from: z - 0.036, to: z + 0.036, bevel: 0.01, mat: M.worn }); }
    });
  });
}
const pinAt = (m, [x, y], r, z) => pin(m, x, y, r, z);

// ── Views ────────────────────────────────────────────────────────────────────
/** One engine does two jobs: it turns the wheels, and its pump pushes oil to the arms at both ends. The pump is moved to the near side so that it shows. */
function inside(m) {
  engine(m, { x: [-1.62, -0.62], y: [0.9, 1.42], w: 0.42, n: 4 });
  gearbox(m, { x: [-0.6, 0.16], y: 0.98, r: 0.24, part: 'wheel-shafts' });
  shaft(m, [0.2, 0.95, 0], [1.0, 0.7, 0], 0.05, 'wheel-shafts');
  axle(m, { x: 1.1, y: 0.66, w: 0.68, r: 0.08, part: 'wheel-shafts' }); axle(m, { x: -1.1, y: 0.485, w: 0.68, r: 0.06, part: 'wheel-shafts' });
  pump(m, { x: [0.2, 0.62], y: 1.24, z: 0.4, r: 0.15 });
  hoses(m, 'hoses', [
    [[0.6, 1.2, 0.4], [1.1, 1.2, 0.3], [1.7, 1.15, 0.12], [2.1, 1.3, 0.06], [...onBoom(REST, 0.5, 0.42), 0.02], [...onBoom(REST, 1.1, 0.8), 0], [...onBoom(REST, 1.6, 0.8), 0]],
    [[...onBoom(REST, 1.6, 0.8), 0], [...onBoom(REST, 2.3, 0.4), 0.16], [...onBoom(REST, 2.75, 0.24), 0.16], [...onStick(REST, 0.27, 0.34), 0.02]],
    [[0.62, 1.28, 0.42], [1.2, 1.42, 0.5], [1.7, 1.45, 0.62], [1.87, 1.42, 0.8]],
    [[0.2, 1.2, 0.4], [0.0, 1.0, 0.44], [-0.4, 0.82, 0.42]],
  ], 0.026);
}
export const views = {
  whole: { says: 'A backhoe has two buckets. The front one scoops and the back one digs.' },
  parts: {
    says: 'The front bucket scoops and carries. The arm at the back digs.',
    build: () => without(build(), 'load', 'heap'),
    plain: (s) => !!s.ram && s.part !== 'legs',
    shows: [
      { name: 'Front bucket', hue: 'purple', of: ['front-bucket'], tells: 'It scoops up a big, wide load.' },
      { name: 'Cab', hue: 'blue', of: ['cab'], tells: 'The driver sits in here.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], tells: 'They roll it along the road.' },
      { name: 'Stabilizers', hue: 'pink', of: ['legs'], tells: 'They hold it still while it digs.' },
      { name: 'Boom', hue: 'orange', of: ['boom'], tells: 'It lifts the digging arm up high.' },
      { name: 'Arm', hue: 'cyan', of: ['stick'], tells: 'It reaches out to the dirt.' },
      { name: 'Back bucket', hue: 'purple', of: ['back-bucket'], tells: 'It digs deep holes in the ground.' },
    ],
  },
  inside: {
    says: 'One engine does two jobs. It turns the wheels, and it pumps oil that moves both buckets.',
    build: () => { const m = build(); inside(m); return without(m, 'load', 'heap'); },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], tells: 'It makes the power.' },
      { name: 'Oil pump', hue: 'purple', of: ['pump'], tells: 'It pushes the oil along.' },
      { name: 'Hoses', hue: 'cyan', of: ['hoses'], tells: 'They carry oil to the arms.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], tells: 'It gets longer to push the arms.' },
      { name: 'Axles', hue: 'pink', of: ['wheel-shafts'], tells: 'They turn the wheels.' },
    ],
  },
};
