/** A 22-ton crawler excavator, facing left, lifting a full bucket. Metres; the front is -x and its left side faces the child. */
import { Model, at, circle, rect, round, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { flow, stepOf } from '../../kit/workings.mjs';
import { EARTH, dice, heap, lump, pin, ram, through, trackShoes } from '../../kit/parts.mjs';

export const view = { from: [-10.6, 5.0, 16.5], to: [-2.2, 2.75, 0], fov: 26, size: 1000 };
const earth = [paint('#6b4a2f', 0.02), paint('#7a5637', 0.02), paint('#5c3e27', 0.02)];
const D = Math.PI / 180;
const turn = (deg, x, y) => [x * Math.cos(deg * D) - y * Math.sin(deg * D), x * Math.sin(deg * D) + y * Math.cos(deg * D)];

/** It reaches to the heap, curls a bucketful in, lifts it high, tips it out and goes back. `t` runs 0 to 1. */
const dig = (t) => ({
  boom: through(t, [[0, 33], [0.16, 24], [0.34, 24], [0.56, 44], [0.72, 44], [0.95, 33]]),
  stick: through(t, [[0, -72], [0.16, -46], [0.34, -78], [0.56, -45], [0.72, -45], [0.95, -72]]),
  bucket: through(t, [[0, -120], [0.16, -78], [0.36, -160], [0.56, -160], [0.67, -28], [0.74, -28], [0.95, -120]]),
});
export const motion = { seconds: 11, frames: 66, turn: 14, build: (t) => { const m = build({ ...dig(t), load: false }); dug(m, t); return m; } };

/** What makes it move: the engine turns the pump, and the pump pushes oil through hoses into the rams.
 * The pump is at the near end of the engine so that a child sees it; on many machines this size it is at the far end. */
function inside(m, { on = HERE_ON, t, loop } = {}) {
  m.part('engine', () => {
    m.box({ x: [0.72, 1.5], y: [1.3, 1.72], z: [-1.05, 0.28], bevel: 0.03, r: 0.05, mat: M.steel });
    m.box({ x: [0.8, 1.42], y: [1.72, 1.98], z: [-1.0, 0.23], bevel: 0.03, r: 0.04, mat: M.dark });
    for (let i = 0; i < 6; i++) { const z = 0.12 - i * 0.2; m.move(at(1.11, 1.98, z), () => m.ext({ pts: circle(0.085, 24), axis: 'y', from: 0, to: 0.09, bevel: 0.02, mat: M.worn })); m.rod([0.8, 1.86, z], [0.62, 1.86, z], 0.035, M.worn, { n: 12 }); }
    m.rod([0.62, 1.86, 0.18], [0.62, 1.86, -0.96], 0.06, M.dark, { bevel: 0.015 });
    m.box({ x: [0.8, 1.42], y: [1.22, 1.3], z: [-0.95, 0.18], bevel: 0.02, mat: M.dark });
    // The near end: the flywheel housing that the pump bolts to. The near side: oil filters and ribs.
    m.rod([1.1, 1.5, 0.28], [1.1, 1.5, 0.36], 0.3, M.worn, { n: 40, bevel: 0.02 });
    for (const z of [-0.1, -0.34]) m.rod([0.62, 1.34, z], [0.62, 1.62, z], 0.075, M.worn, { n: 20, bevel: 0.02 });
    // The exhaust goes up to the pipe on the cover, and the fan turns at the far end.
    m.rod([0.62, 1.86, -0.62], [0.72, 2.12, -0.62], 0.055, M.dark); m.rod([0.72, 2.12, -0.62], [1.3, 2.2, -0.62], 0.055, M.dark); m.rod([1.3, 2.18, -0.62], [1.3, 2.86, -0.62], 0.055, M.dark);
    for (let i = 0; i < 8; i++) { const a = ((i * 45 + stepOf(t, loop, 8)) * Math.PI) / 180; m.rod([1.1, 1.72, -1.14], [1.1 + 0.42 * Math.cos(a), 1.72 + 0.42 * Math.sin(a), -1.14], 0.05, M.worn, { n: 8, loop }); }
  });
  m.part('pump', () => {
    m.rod([1.1, 1.5, 0.28], [1.1, 1.5, 0.42], 0.17, M.steel, { n: 32, bevel: 0.02 });
    m.rod([1.1, 1.5, 0.42], [1.1, 1.5, 0.86], 0.27, M.steel, { n: 40, bevel: 0.05 });
    m.rod([1.1, 1.5, 0.86], [1.1, 1.5, 1.04], 0.19, M.dark, { n: 32, bevel: 0.04 });
    for (let i = 0; i < 6; i++) { const a = ((i * 60 + stepOf(t, loop, 6)) * Math.PI) / 180; m.rod([1.1 + 0.2 * Math.cos(a), 1.5 + 0.2 * Math.sin(a), 0.86], [1.1 + 0.2 * Math.cos(a), 1.5 + 0.2 * Math.sin(a), 0.9], 0.03, M.worn, { n: 8, loop }); }
  });
  m.part('hoses', () => {
    const h = (pts, r = 0.035) => m.hose({ pts, r, mat: M.steel, tag: 'oil' }), oil = (pts) => { h(pts); flow(m, 'hoses', pts, { t, loop, gap: 0.3, r: 0.05, over: ['oil'] }); };
    // From the pump to the valve under the driver, and on to the foot of the boom and its two rams.
    for (const d of [0, 0.11]) oil([[0.95, 1.62 + d, 0.66], [0.6, 1.72 + d, 0.6], [0.2, 1.62 + d, 0.3], [0.02, 1.5 + d, 0.1]]);
    m.box({ x: [-0.3, 0.04], y: [1.3, 1.62], z: [-0.16, 0.26], bevel: 0.03, r: 0.03, mat: M.steel });
    for (const z of [-0.14, -0.06]) h([[-0.2, 1.62, z], [-0.24, 1.86, z], on.boom(0.02, 0.36, z), on.boom(0.25, 0.42, z)], 0.03);
    h([on.boom(3.3, 1.22, -0.2), on.boom(3.2, 1.45, -0.14), on.boom(2.95, 1.5, -0.08)], 0.03);
    h([on.boom(5.2, 0.45, -0.2), on.boom(5.5, 0.36, -0.2), on.boom(5.95, 0.42, -0.2), on.stick(0.1, 0.62, -0.16), on.stick(0.5, 0.62, -0.08)], 0.03);
    for (const z of [-0.4, 0.4]) oil([[-0.3, 1.4, z * 0.4], [-0.5, 1.28, z * 0.8], [-0.72, 1.3, z], [-0.86, 1.42, z]]);
  });
}

const facing = ({ boom, stick }) => { const a = turn(boom, 5.7, 0); return { boom: (x, y, z) => { const p = turn(boom, x, y); return [-0.16 - p[0], 1.78 + p[1], z]; }, stick: (x, y, z) => { const p = turn(stick, x, y); return [-0.16 - a[0] - p[0], 1.78 + a[1] + p[1], z]; } }; };
const HERE = { boom: 33, stick: -72, bucket: -158 }, HERE_ON = facing(HERE), on = HERE_ON;
/** With the covers off it digs in the air: down, curl, up, tip and back to where the still stands. */
const work = (t) => ({
  boom: through(t, [[0, 33], [0.2, 25], [0.42, 25], [0.66, 44], [0.8, 44], [1, 33]]),
  stick: through(t, [[0, -72], [0.2, -48], [0.42, -76], [0.66, -48], [0.8, -48], [1, -72]]),
  bucket: through(t, [[0, -158], [0.2, -80], [0.42, -160], [0.64, -160], [0.74, -50], [0.82, -50], [1, -158]]),
});
export const views = {
  whole: { says: 'An excavator digs with one long, strong arm.' },
  parts: {
    says: 'The boom lifts. The arm reaches. The bucket scoops.',
    build: () => build({ load: false }),
    plain: (s) => !!s.ram,
    shows: [
      { name: 'Tracks', hue: 'cyan', of: ['tracks', 'undercarriage'], at: [0, 0.45, 1.4], tells: 'They roll it along the ground.' },
      { name: 'Cab', hue: 'blue', of: ['cab', 'cab-glass'], at: [-0.1, 2.2, 1.42], put: [82, 33], tells: 'The driver sits in here.' },
      { name: 'Engine cover', hue: 'amber', of: ['body', 'counterweight'], at: [1.45, 1.75, 1.36], put: [101, 46], tells: 'It keeps the engine safe and dry.' },
      { name: 'Boom', hue: 'orange', of: ['boom'], at: on.boom(2.6, 0.9, 0.27), tells: 'It lifts the arm up high.' },
      { name: 'Arm', hue: 'pink', of: ['stick'], at: on.stick(1.2, 0.08, 0.2), tells: 'It reaches out to the dirt.' },
      { name: 'Bucket', hue: 'purple', of: ['bucket'], at: on.stick(3.45, 0.1, 0.55), tells: 'It scoops up the dirt.' },
    ],
  },
  inside: {
    says: 'The engine turns the pump. The pump pushes oil through the hoses, and the oil moves the rams.',
    build: () => { const m = build({ load: false }); inside(m); return m; },
    motion: { seconds: 9, frames: 54, turn: 14, travels: true, build: (t) => { const pose = work(t), m = build({ ...pose, load: false }); inside(m, { on: facing(pose), t, loop: 18 }); return m; } },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [1.11, 2.05, -0.3], tells: 'It makes the digger strong.' },
      { name: 'Pump', hue: 'purple', of: ['pump'], at: [1.1, 1.5, 0.9], tells: 'It pushes the oil along.' },
      { name: 'Hoses', hue: 'cyan', of: ['hoses', (s) => !!s.hose], at: on.boom(2.0, 1.22, -0.1), tells: 'They carry oil to the arm.' },
      { name: 'Ram', hue: 'blue', of: [(s) => !!s.ram], at: [-1.19, 2.25, 0.49], tells: 'It pushes the big arm up.' },
    ],
  },
};

/** `boom`, `stick` and `bucket` are the angles of the three arms, in degrees from level. */
export function build({ boom = 33, stick = -72, bucket = -158, travel = 0, load = true, shoes = 46, m = new Model() } = {}) {
  for (const z of [-1.19, 1.19]) track(m, z, travel, shoes);
  carBody(m);
  house(m);
  cab(m);
  arm(m, boom, stick, bucket, load);
  return m;
}

function track(m, zc, travel, count) {
  const half = 1.72, yc = 0.47;
  trackShoes(m, { half, r: 0.4, yc, zc, w: 0.3, count, travel });
  m.part('undercarriage', () => {
    const z0 = zc - 0.2, z1 = zc + 0.2;
    m.ext({ pts: round([[-1.34, 0.24], [1.3, 0.24], [1.34, 0.42], [1.16, 0.66], [-1.16, 0.66], [-1.34, 0.46]], 0.05), from: z0, to: z1, bevel: 0.03, mat: M.frame, over: 'roller' });
    for (let i = 0; i < 7; i++) {
      const x = -1.26 + i * 0.42;
      m.move(at(x, 0.2), () => { m.ext({ pts: circle(0.115, 24), from: z0, to: z1 - 0.03, bevel: 0.02, mat: M.dark, tag: 'roller' }); m.ext({ pts: circle(0.05, 16), from: z1 - 0.03, to: z1 - 0.005, bevel: 0.012, mat: M.worn, tag: 'roller' }); });
    }
    for (const x of [-0.6, 0.6]) m.move(at(x, 0.76), () => m.ext({ pts: circle(0.075, 18), from: z0, to: z1 + 0.02, bevel: 0.015, mat: M.dark }));
    m.move(at(-half, yc), () => { // the idler
      m.ext({ pts: circle(0.355, 40), from: z0 + 0.05, to: z1, bevel: 0.03, mat: M.dark });
      m.ext({ pts: circle(0.25, 36), from: z1, to: z1 + 0.02, bevel: 0.012, mat: M.frame });
      m.ext({ pts: circle(0.1, 24), from: z1 + 0.02, to: z1 + 0.07, bevel: 0.02, mat: M.worn });
    });
    m.move(at(half, yc, 0, travel * 9), () => { // the drive sprocket
      const teeth = Array.from({ length: 63 }, (_, i) => { const a = (i / 63) * 2 * Math.PI, q = [0.33, 0.375, 0.33][i % 3]; return [q * Math.cos(a), q * Math.sin(a)]; });
      m.ext({ pts: teeth, from: z0 + 0.12, to: z1 - 0.06, bevel: 0.012, mat: M.worn, crease: 10 });
      m.ext({ pts: circle(0.26, 36), from: z1 - 0.06, to: z1 + 0.04, bevel: 0.03, mat: M.digger });
      m.ext({ pts: circle(0.15, 28), from: z1 + 0.04, to: z1 + 0.09, bevel: 0.02, mat: M.diggerDark });
      for (let i = 0; i < 9; i++) { const a = (i / 9) * 2 * Math.PI; m.move(at(0.205 * Math.cos(a), 0.205 * Math.sin(a)), () => m.ext({ pts: circle(0.02, 6), from: z1 + 0.04, to: z1 + 0.058, mat: M.steel })); }
    });
  });
}

/** The heap it digs at, and the earth that rides in the bucket and falls out of it. */
export function dug(m, t, { pose = dig, heapX = -7.55, heapR = 1.35, from = 0.3, tip = 0.615, fall = 0.09, land = [-7.55, 0.4], spread = 1.5 } = {}) {
  const now = pose(t);
  m.time = t;
  const inBucket = ({ boom, stick, bucket }, x, y) => {
    const a = turn(boom, 5.7, 0), b = turn(stick, 2.9, 0), c = turn(bucket, x, y);
    return [-0.16 - (a[0] + b[0] + c[0]), 1.78 + a[1] + b[1] + c[1]];
  };
  m.part('heap', () => heap(m, { x: heapX, rx: heapR, rz: 1.5, h: 0.85, mats: EARTH, count: 70, size: 0.17 }));
  const rnd = dice(41);
  m.part('load', () => {
    for (let i = 0; i < 26; i++) {
      const u = rnd(), x = 0.22 + u * 1.05, y = -0.5 * Math.sin(u * 2.7 + 0.2) + rnd() * 0.45, z = (rnd() - 0.5) * 0.62, r = 0.09 + rnd() * 0.1, go = tip + (1 - u) * 0.03 + rnd() * 0.02, down = go + fall, to = [land[0] + (rnd() - 0.5) * spread, land[1] + rnd() * 0.4];
      let p = inBucket(now, x, y), spin = -now.bucket;
      if (t > go) { const f = Math.min(1, (t - go) / (down - go)), a = pose(go), q = inBucket(a, x, y); p = [q[0] + (to[0] - q[0]) * f, q[1] + (to[1] - q[1]) * f * f]; spin = f * 220 - a.bucket; }
      lump(m, [...p, z], r, i, EARTH, spin, { loose: true, when: [from, down - 0.004] });
    }
  });
}

function carBody(m) {
  m.part('undercarriage', () => {
    m.ext({ pts: rect(-1.0, 0.45, 1.0, 0.86), from: -0.9, to: 0.9, bevel: 0.04, mat: M.frame });
    m.ext({ pts: circle(0.66, 48), axis: 'y', from: 0.86, to: 1.04, bevel: 0.02, mat: M.steel });
  });
}

const slats = (m, x0, x1, y0, y1, z, count) => {
  for (let i = 0; i < count; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / count, h = ((y1 - y0) / count) * 0.32; m.paint({ p: [[x0, y - h, z], [x1, y - h, z], [x1, y + h, z], [x0, y + h, z]], n: [0, 0, 1], mat: M.gap }); }
};
const seam = (m, pts, z) => { m.paint({ p: pts.map(p => [...p, z]), n: [0, 0, 1], mat: M.gap, width: 0.018 }); };

function house(m) {
  m.part('body', () => {
    m.ext({ pts: round([[-1.5, -1.38], [1.7, -1.38], [2.1, -1.2], [2.1, 1.2], [1.7, 1.38], [-1.5, 1.38]], 0.08).map(p => [p[0], p[1]]), axis: 'y', from: 1.04, to: 1.22, bevel: 0.03, mat: M.graphite, tag: 'deck' });
    // Left side, behind the cab: the cooling pack's doors.
    m.box({ x: [0.42, 1.78], y: [1.22, 2.12], z: [0.5, 1.36], bevel: 0.05, r: 0.06, mat: M.digger });
    seam(m, [[1.12, 1.26], [1.12, 2.08]], 1.36);
    slats(m, 0.54, 1.02, 1.42, 1.96, 1.36, 9);
    slats(m, 1.24, 1.66, 1.62, 1.96, 1.36, 5);
    m.paint({ p: [[1.2, 1.44, 1.36], [1.3, 1.44, 1.36], [1.3, 1.49, 1.36], [1.2, 1.49, 1.36]], n: [0, 0, 1], mat: M.black });
    // Engine cover.
    m.box({ x: [0.42, 1.78], y: [1.22, 2.12], z: [-1.36, 0.5], bevel: 0.04, mat: M.digger });
    m.ext({ pts: round([[0.6, 2.12], [1.74, 2.12], [1.66, 2.36], [0.7, 2.36]], 0.06), from: -1.1, to: 0.95, bevel: 0.05, mat: M.digger });
    for (let i = 0; i < 6; i++) { const z = 0.7 - i * 0.16; m.paint({ p: [[0.82, 2.36, z], [1.54, 2.36, z], [1.54, 2.36, z - 0.06], [0.82, 2.36, z - 0.06]], n: [0, 1, 0], mat: M.gap }); }
    m.rod([1.3, 2.36, -0.62], [1.3, 2.86, -0.62], 0.07, M.dark, { bevel: 0.01 });
    // Tool box and fuel tank on the far side.
    m.box({ x: [-1.46, -0.5], y: [1.22, 1.86], z: [-1.36, -0.5], bevel: 0.05, r: 0.05, mat: M.digger });
    m.box({ x: [-0.5, 0.42], y: [1.22, 2.06], z: [-1.36, -0.5], bevel: 0.05, r: 0.05, mat: M.digger });
    // The post the boom hangs on.
    for (const z of [-0.36, 0.3]) m.ext({ pts: round([[-0.95, 1.22], [0.35, 1.22], [0.0, 1.98], [-0.32, 1.98]], 0.12), from: z, to: z + 0.06, bevel: 0.015, mat: M.graphite });
    // Handrails.
    for (const x of [-1.38, -0.62]) m.rod([x, 1.86, -1.3], [x, 2.42, -1.3], 0.02, M.black, { n: 10 });
    m.rod([-1.38, 2.42, -1.3], [-0.62, 2.42, -1.3], 0.02, M.black, { n: 10 });
  });
  m.part('counterweight', () => {
    m.ext({ pts: round([[1.8, -1.38], [2.3, -1.38], [2.74, -0.8], [2.82, 0], [2.74, 0.8], [2.3, 1.38], [1.8, 1.38]], [0.04, 0.4, 0.8, 1.2, 0.8, 0.4, 0.04], 5), axis: 'y', from: 1.08, to: 2.16, bevel: 0.07, mat: M.graphite, crease: 40 });
  });
}

function cab(m) {
  const outline = round([[-1.5, 1.24], [0.34, 1.24], [0.34, 2.92], [-1.12, 2.92], [-1.5, 2.1]], [0.05, 0.05, 0.16, 0.2, 0.12]);
  const door = round([[-1.36, 1.72], [-0.42, 1.72], [-0.42, 2.76], [-1.04, 2.76], [-1.36, 2.08]], [0.06, 0.06, 0.08, 0.12, 0.08]);
  const quarter = round([[-0.3, 1.72], [0.22, 1.72], [0.22, 2.76], [-0.3, 2.76]], 0.07);
  m.part('cab', () => {
    m.box({ x: [-1.44, 0.3], y: [1.24, 1.34], z: [0.5, 1.36], mat: M.black });
    m.ext({ pts: outline, holes: [door, quarter], from: 0.42, to: 0.5, bevel: 0.012, mat: M.black });
    m.box({ x: [0.26, 0.34], y: [1.34, 2.88], z: [0.5, 1.34], mat: M.black });
    // Seat, armrest and lever, seen through the glass.
    m.box({ x: [-0.55, 0.0], y: [1.62, 1.76], z: [0.7, 1.16], bevel: 0.03, r: 0.05, mat: M.seat });
    m.move(at(-0.02, 1.7, 0, -10), () => m.box({ x: [-0.02, 0.12], y: [0, 0.82], z: [0.72, 1.14], bevel: 0.04, r: 0.05, mat: M.seat }));
    m.rod([-0.62, 1.7, 1.2], [-0.68, 1.98, 1.2], 0.022, M.black, { n: 10 });
    m.ball({ at: [-0.685, 2.0, 1.2], r: 0.04, mat: M.black });
  });
  m.part('cab-glass', () => { // the windshield lies on the slant between the posts
    m.ext({ pts: [[-1.47, 1.42], [-1.45, 1.42], [-1.45, 2.1], [-1.1, 2.86], [-1.14, 2.86], [-1.485, 2.1]], from: 0.54, to: 1.32, mat: M.glass, convex: false, crease: 5 });
  });
  m.part('cab', () => {
    m.ext({ pts: outline, holes: [door, quarter], from: 1.34, to: 1.42, bevel: 0.016, mat: M.digger });
    seam(m, [[-0.36, 1.3], [-0.36, 2.86]], 1.42);
    seam(m, [[-1.42, 1.62], [-0.36, 1.62]], 1.42);
    m.box({ x: [-0.62, -0.46], y: [1.52, 1.56], z: [1.42, 1.45], bevel: 0.01, mat: M.black });
    m.ext({ pts: round(rect(-1.16, -1.44, 0.38, -0.4), 0.12), axis: 'y', from: 2.92, to: 2.98, bevel: 0.02, mat: M.digger });
  });
  m.part('cab-glass', () => {
    m.ext({ pts: door, from: 1.36, to: 1.38, mat: M.glass });
    m.ext({ pts: quarter, from: 1.36, to: 1.38, mat: M.glass });
  });
  m.part('cab', () => {
    for (const z of [0.56, 1.24]) m.box({ x: [-1.24, -1.14], y: [2.98, 3.08], z: [z - 0.08, z + 0.08], bevel: 0.015, mat: M.black });
    m.rod([0.12, 2.98, 0.8], [0.12, 3.14, 0.8], 0.06, M.amber, { bevel: 0.02 });
    m.rod([-1.46, 1.8, 1.44], [-1.46, 2.3, 1.5], 0.014, M.black, { n: 8 });
    m.box({ x: [-1.52, -1.4], y: [2.14, 2.44], z: [1.5, 1.54], bevel: 0.012, r: 0.03, mat: M.black });
  });
}

function arm(m, boomDeg, stickDeg, bucketDeg, load) {
  // In here x runs forward from the boom's foot.
  m.move(at(-0.16, 1.78).multiply(turnY(180)), () => {
    const B = (x, y) => turn(boomDeg, x, y), tip = B(5.7, 0);
    const S = (x, y) => { const q = turn(stickDeg, x, y); return [tip[0] + q[0], tip[1] + q[1]]; };
    m.part('boom', () => {
      m.move(at(0, 0, 0, boomDeg), () => {
        m.ext({ pts: round([[-0.24, -0.1], [0.1, -0.24], [1.5, 0.2], [2.75, 0.52], [5.2, -0.1], [5.2, 0.38], [3.1, 1.24], [2.3, 1.24], [0.0, 0.24], [-0.24, 0.12]], [0.12, 0.12, 1.2, 0.9, 0.03, 0.03, 0.5, 0.5, 0.12, 0.1], 8), from: -0.27, to: 0.27, bevel: 0.03, mat: M.digger, convex: false, crease: 24, tag: 'boom' });
        for (const s of [1, -1]) { m.paint({ p: [[0.5, 0.12], [2.2, 0.86], [3.0, 0.88], [5.3, 0.06]].map(p => [p[0], p[1], s * 0.27]), n: [0, 0, s], mat: M.diggerDark, width: 0.02 }); }
        pin(m, 0, 0, 0.11, 0.27);
        pin(m, 2.35, 0.62, 0.12, 0.27);
        for (const z of [-0.16, 0.1]) m.ext({ pts: round([[2.35, 1.2], [3.05, 1.2], [2.82, 1.52], [2.6, 1.52]], 0.09), from: z, to: z + 0.06, bevel: 0.012, mat: M.digger });
        for (const z of [-0.27, 0.21]) m.ext({ pts: round([[4.86, -0.02], [5.6, -0.2], [5.9, -0.12], [5.9, 0.14], [5.6, 0.24], [4.86, 0.5]], [0.02, 0.12, 0.1, 0.1, 0.12, 0.02]), from: z, to: z + 0.06, bevel: 0.014, mat: M.digger });
        pin(m, 5.7, 0, 0.13, 0.27);
        m.hose({ pts: [[0.25, 0.42, -0.14], [1.1, 0.78, -0.14], [2.0, 1.22, -0.14], [2.7, 1.33, -0.2], [3.3, 1.22, -0.2]], r: 0.03, mat: M.hose });
        m.hose({ pts: [[0.25, 0.42, -0.06], [1.1, 0.78, -0.06], [2.0, 1.22, -0.06], [2.7, 1.33, -0.24], [3.3, 1.22, -0.24], [4.6, 0.7, -0.2], [5.5, 0.36, -0.2]], r: 0.03, mat: M.hose });
      });
      for (const z of [-0.4, 0.4]) ram(m, [0.62, -0.42], B(2.35, 0.62), z, 0.085, 1.45);
    });
    m.part('stick', () => {
      ram(m, B(2.72, 1.42), S(-0.72, 0.3), 0, 0.09, 1.95);
      m.move(at(tip[0], tip[1], 0, stickDeg), () => {
        m.ext({ pts: round([[-0.86, 0.2], [-0.05, -0.27], [0.35, -0.27], [2.85, -0.14], [3.02, 0], [2.85, 0.14], [0.55, 0.46], [-0.7, 0.46], [-0.88, 0.36]], [0.1, 0.15, 0.3, 0.1, 0.12, 0.1, 0.4, 0.1, 0.1]), from: -0.2, to: 0.2, bevel: 0.028, mat: M.digger });
        for (const s of [1, -1]) m.paint({ p: [[0.3, 0.1], [2.5, 0.0]].map(p => [p[0], p[1], s * 0.2]), n: [0, 0, s], mat: M.diggerDark, width: 0.02 });
        pin(m, -0.72, 0.3, 0.085, 0.2);
        for (const z of [-0.13, 0.07]) m.ext({ pts: round([[0.2, 0.42], [0.75, 0.4], [0.55, 0.66], [0.36, 0.66]], 0.08), from: z, to: z + 0.06, bevel: 0.012, mat: M.digger });
      });
    });
    const K = (x, y) => { const q = turn(bucketDeg, x, y), a = S(2.9, 0); return [a[0] + q[0], a[1] + q[1]]; };
    // The linkage: a rocker from the stick and a link to the bucket meet at the end of the bucket cylinder.
    const p0 = S(2.45, 0), p1 = K(0.02, 0.42), dx = p1[0] - p0[0], dy = p1[1] - p0[1], d = Math.min(1.18, Math.hypot(dx, dy)), h = Math.sqrt(Math.max(0.01, 0.6 ** 2 - (d / 2) ** 2));
    const j = [p0[0] + dx / 2 - (dy / d) * h, p0[1] + dy / 2 + (dx / d) * h];
    const bar = (a, b, z, w) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); m.move(at(a[0], a[1], 0, Math.atan2(b[1] - a[1], b[0] - a[0]) / D), () => m.ext({ pts: round(rect(-w, -w, l + w, w), w * 0.98), from: z, to: z + 0.06, bevel: 0.012, mat: M.diggerDark })); };
    m.part('bucket', () => {
      ram(m, S(0.46, 0.56), j, 0, 0.078, 1.35);
      for (const z of [-0.29, 0.23]) bar(p0, j, z, 0.07);
      for (const z of [-0.17, 0.11]) bar(j, p1, z, 0.07);
      pin(m, ...j, 0.06, 0.29); pin(m, ...p0, 0.06, 0.29);
      m.move(at(...S(2.9, 0), 0, bucketDeg), () => {
        const shell = round([[0.02, -0.12], [-0.02, 0.36], [0.35, 0.86], [0.95, 0.86], [1.38, 0.35], [1.52, -0.3]], [0, 0.2, 0.35, 0.45, 0.6, 0], 8), W = 0.6;
        const inner = shell.map(([x, y]) => [x + (0.7 - x) * 0.05, y + (0.1 - y) * 0.05]);
        m.ext({ pts: shell, from: -W, to: -W + 0.05, bevel: 0.01, mat: M.diggerDark });
        m.ext({ pts: [...shell, ...[...inner].reverse()], from: -W + 0.05, to: W - 0.05, mat: M.digger, convex: false, crease: 40 });
        if (load) m.part('load', () => {
          m.ext({ pts: round([[0.1, -0.05], [0.15, 0.3], [0.9, 0.6], [1.4, 0.0], [1.44, -0.22], [1.15, -0.44], [0.75, -0.52], [0.35, -0.36]], 0.12, 3), from: -W + 0.06, to: W - 0.06, bevel: 0.16, mat: earth[0], crease: 60 });
          let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
          for (let i = 0; i < 90; i++) { const x = 0.2 + rnd() * 1.1, z = (rnd() - 0.5) * 0.95, y = -0.1 - 0.4 * Math.sin((x / 1.45) * Math.PI) * (1 - Math.abs(z) * 0.7), r = 0.02 + rnd() ** 2 * 0.075; m.move(at(x, y, z, rnd() * 90), () => m.ext({ pts: circle(r, 6 + (i % 3)), from: -r * 0.8, to: r * 0.8, bevel: r * 0.35, mat: earth[i % 3], crease: 5, noShadow: true })); }
        });
        m.ext({ pts: shell, from: W - 0.05, to: W, bevel: 0.01, mat: M.digger });
        // Digging has scraped the paint off the edge that cuts and the heel that drags.
        m.paint({ p: [[1.51, -0.29, W], [1.37, 0.34, W], [1.26, 0.3, W], [1.4, -0.27, W]], n: [0, 0, 1], mat: M.worn, opacity: 0.75 });
        m.paint({ p: [[0.06, 0.5, W], [0.34, 0.85, W], [0.92, 0.85, W], [1.2, 0.58, W], [0.9, 0.76, W], [0.4, 0.75, W]], n: [0, 0, 1], mat: M.worn, opacity: 0.5 });
        for (const z of [-0.3, 0.24]) m.ext({ pts: round([[-0.12, -0.1], [0.2, -0.16], [0.45, 0.5], [0.3, 0.75], [-0.1, 0.5]], 0.09), from: z, to: z + 0.06, bevel: 0.012, mat: M.digger });
        pin(m, 0, 0, 0.08, 0.3); pin(m, 0.02, 0.42, 0.06, 0.3);
        for (let i = 0; i < 5; i++) { const z = -0.52 + i * 0.26; m.ext({ pts: [[1.36, -0.02], [1.5, -0.08], [1.62, -0.52], [1.58, -0.53], [1.42, -0.26]], from: z - 0.055, to: z + 0.055, bevel: 0.015, mat: M.worn }); }
      });
    });
  });
}
