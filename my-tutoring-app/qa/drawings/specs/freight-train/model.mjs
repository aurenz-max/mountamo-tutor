/** A freight train rolling by: the locomotive and its wagons, with the sleepers running past beneath. Metres; the rail top is y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { EARTH, dice, line, lump } from '../../kit/parts.mjs';
import { build as locomotive } from '../locomotive/model.mjs';
import { vertsOf } from '../../kit/solids.mjs';
import { engine, without } from '../../kit/workings.mjs';

export const view = { from: [-37, 9.5, 27], to: [9, 1.6, 0], fov: 24, size: 1500 };
const under = paint('#20262f', 0.35, 0.6), SPEED = 5.4; // metres a second
export const motion = { seconds: 6, frames: 12, build };

export function build(t = 0) {
  const m = new Model();
  m.time = t;
  track(m, t);
  locomotive({ m, track: false, t, seconds: 6, speed: SPEED });
  hopper(m, 19.6, paint('#7c3a2b', 0.35, 0.3), t);
  box(m, 34.2, paint('#1f7a54', 0.45, 0.3), t);
  tank(m, 48.8, paint('#d9dfe7', 0.5, 0.25), t);
  containers(m, 63.4, t);
  return m;
}

function track(m, t) {
  const pitch = 0.6, loop = Math.round((SPEED * 6) / pitch), slide = ((t * loop) % 1) * pitch;
  m.part('track', () => {
    m.ext({ pts: [[2.5, -0.62], [1.7, -0.3], [-1.7, -0.3], [-2.5, -0.62]], axis: 'x', from: -12.6, to: 70.6, mat: paint('#3a414d', 0.05), tag: 'bed', noShadow: true });
    for (let i = 0; i < 137; i++) { const x = -12.4 + i * pitch + slide; m.box({ x: [x, x + 0.24], y: [-0.3, -0.18], z: [-1.3, 1.3], mat: paint('#54483d', 0.1), noShadow: true, loop, over: 'bed' }); }
    for (const z of [-0.75, 0.75]) { m.box({ x: [-12.4, 70.6], y: [-0.18, -0.03], z: [z - 0.05, z + 0.05], mat: paint('#5a3d2b', 0.2) }); m.box({ x: [-12.4, 70.6], y: [-0.03, 0], z: [z - 0.036, z + 0.036], mat: M.chrome }); }
  });
}

/** A two-axle bogie, with marks on its wheels that go round. */
function bogie(m, cx, t) {
  const r = 0.46, loop = Math.round((SPEED * 6) / (2 * Math.PI * r / 4)), deg = ((t * loop) % 1) * 90;
  m.part('wheels', () => { for (const dx of [-0.9, 0.9]) m.move(at(cx + dx, r), () => {
    m.ext({ pts: circle(r, 20), from: 0.69, to: 0.82, mat: M.worn });
    for (let i = 0; i < 4; i++) { const a = (i * 90 + deg) * Math.PI / 180; m.ext({ pts: circle(0.07, 10, 0.29 * Math.cos(a), 0.29 * Math.sin(a)), from: 0.82, to: 0.825, mat: M.gap, loop }); }
  }); });
  m.part('trucks', () => {
    m.ext({ pts: round([[-1.2, 0.36], [-1.2, 0.62], [-0.45, 0.84], [0.45, 0.84], [1.2, 0.62], [1.2, 0.36], [0.65, 0.36], [0.35, 0.22], [-0.35, 0.22], [-0.65, 0.36]], 0.07).map(p => [p[0] + cx, p[1]]), from: 0.9, to: 1.04, mat: under });
    for (const dx of [-0.9, 0.9]) m.move(at(cx + dx, r), () => m.ext({ pts: circle(0.12, 12), from: 1.04, to: 1.1, mat: M.steel }));
  });
}
function base(m, x0, t) {
  bogie(m, x0 - 4.8, t); bogie(m, x0 + 4.8, t);
  m.part('frame', () => { m.box({ x: [x0 - 6.6, x0 + 6.6], y: [0.92, 1.16], z: [-0.4, 0.4], bevel: 0.03, mat: under }); for (const s of [-1, 1]) m.box({ x: s < 0 ? [x0 - 7.3, x0 - 6.6] : [x0 + 6.6, x0 + 7.3], y: [0.84, 1.06], z: [-0.13, 0.13], bevel: 0.03, mat: M.steel }); });
}

function hopper(m, x, mat, t) {
  base(m, x, t);
  m.part('coal-wagon', () => {
    m.ext({ pts: [[-6.5, 1.16], [6.5, 1.16], [6.5, 3.3], [-6.5, 3.3]].map(p => [p[0] + x, p[1]]), from: -1.45, to: 1.45, bevel: 0.03, mat, tag: 'coal' });
    for (let i = 0; i <= 12; i++) m.box({ x: [x - 6.46 + i * 1.06, x - 6.32 + i * 1.06], y: [1.2, 3.2], z: [1.45, 1.55], mat });
    m.box({ x: [x - 6.55, x + 6.55], y: [3.18, 3.34], z: [1.45, 1.6], bevel: 0.03, mat });
    const rnd = dice(3), black = [paint('#23262e', 0.4), paint('#171a21', 0.5), paint('#30343e', 0.4)];
    m.ext({ pts: round([[-1.3, 3.3], [1.3, 3.3], [0.7, 3.75], [-0.7, 3.75]], 0.2), axis: 'x', from: x - 6.3, to: x + 6.3, bevel: 0.3, mat: black[1], crease: 50, tag: 'heap' });
    for (let i = 0; i < 55; i++) { const z = (rnd() - 0.4) * 2.2, r = 0.13 + rnd() * 0.13; lump(m, [x - 6.2 + rnd() * 12.4, 3.76 - Math.max(0, Math.abs(z) - 0.6) * 0.65, Math.min(1.25, z)], r, i, black, 0, { noShadow: true, over: 'heap' }); }
  });
}
function box(m, x, mat, t) {
  base(m, x, t);
  m.part('boxcar', () => {
    m.ext({ pts: round([[-1.45, 1.16], [1.45, 1.16], [1.45, 4.1], [0, 4.5], [-1.45, 4.1]], [0, 0, 0.1, 0.8, 0.1]), axis: 'x', from: x - 6.6, to: x + 6.6, bevel: 0.03, mat, tag: 'boxcar' });
    for (let i = 0; i <= 14; i++) { const a = x - 6.5 + i * 0.92; if (a > x - 1.7 && a < x + 1.6) continue; m.box({ x: [a, a + 0.12], y: [1.25, 4.0], z: [1.45, 1.52], mat, on: 'boxcar' }); }
    m.box({ x: [x - 1.5, x + 1.5], y: [1.25, 3.9], z: [1.45, 1.55], bevel: 0.03, mat: paint('#2a946a', 0.45, 0.3), on: 'boxcar' });
    for (const k of [-0.7, 0, 0.7]) line(m, [[x + k, 1.35], [x + k, 3.8]], 1.55, 0.04);
  });
}
function tank(m, x, mat, t) {
  base(m, x, t);
  m.part('tank-wagon', () => {
    m.rod([x - 6.2, 2.65, 0], [x + 6.2, 2.65, 0], 1.42, mat, { n: 56, bevel: 0.35, tag: 'tank' });
    m.ext({ pts: circle(0.45, 28, x, 0), axis: 'y', from: 4.02, to: 4.4, bevel: 0.05, mat, over: 'tank' });
    for (const k of [-3.6, 3.6]) m.rod([x + k - 0.08, 2.65, 0], [x + k + 0.08, 2.65, 0], 1.44, M.graphite, { n: 48, over: 'tank' });
  });
}
function containers(m, x, t) {
  base(m, x, t);
  m.part('containers', () => { for (const [a, b, c] of [[-6.4, -0.1, '#c8382f'], [0.1, 6.4, '#1f63c6']]) {
    const mat = paint(c, 0.45, 0.2), tag = `can${a}`;
    m.box({ x: [x + a, x + b], y: [1.16, 3.8], z: [-1.24, 1.24], bevel: 0.04, mat, tag });
    for (let i = 0; i < 14; i++) m.box({ x: [x + a + 0.2 + i * 0.43, x + a + 0.42 + i * 0.43], y: [1.35, 3.6], z: [1.24, 1.28], mat, on: tag });
  } });
}

// ── Views ────────────────────────────────────────────────────────────────────
const LOCO = ['cab', 'nose', 'hood', 'fuel-tank', 'handrails', 'lights'];
/** What each car carries. */
function inside(m) {
  engine(m, { x: [-0.2, 5.7], y: [1.6, 3.95], w: 1.35, n: 8, fan: false });
  const card = [paint('#b98450', 0.12), paint('#8f6236', 0.12), paint('#c6935d', 0.12)], rnd = dice(9);
  m.part('coal', () => { m.box({ x: [13.4, 25.8], y: [1.3, 3.2], z: [-1.25, 1.2], bevel: 0.1, mat: paint('#23262e', 0.4) }); for (let i = 0; i < 90; i++) lump(m, [13.6 + rnd() * 12, 1.5 + rnd() * 1.5, 1.24], 0.2 + rnd() * 0.12, i, [paint('#3a3f4b', 0.4), paint('#171a21', 0.5)], 0, { noShadow: true }); });
  m.part('crates', () => { for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) for (const z of [-1.2, 0.05]) m.box({ x: [28.0 + i * 1.55, 29.4 + i * 1.55], y: [1.25 + j * 1.3, 2.45 + j * 1.3], z: [z, z + 1.15], bevel: 0.05, mat: card[(i + j) % 3] }); });
  // The tank is most of the way full, with a flat top.
  m.part('oil', () => { const r = 1.3, top = 0.7, a0 = Math.asin(top / r), arc = Array.from({ length: 30 }, (_, i) => { const a = Math.PI - a0 + ((Math.PI + 2 * a0) * i) / 29; return [r * Math.cos(a), 2.65 + r * Math.sin(a)]; }); m.ext({ pts: arc, axis: 'x', from: 42.9, to: 54.7, bevel: 0.08, mat: M.steel }); });
}
const coupling = (s) => s.part === 'frame' && s.mat === M.steel && Math.max(...vertsOf(s).map(p => p[2])) < 0.5, coalOn = (s) => s.part === 'coal-wagon' && (s.tag === 'heap' || s.over === 'heap');
export const views = {
  topics: ['freight train', 'freight car', 'cargo train', 'train car'],
  whole: { says: 'A freight train carries heavy things a very long way.' },
  parts: {
    says: 'One locomotive pulls all the cars. Each car carries something different.',
    build: () => without(build(), 'track'),
    shows: [
      { name: 'Locomotive', hue: 'blue', of: LOCO, at: [2.0, 3.2, 0.9], tells: 'It pulls all the other cars.' },
      { name: 'Coal car', hue: 'purple', of: ['coal-wagon'], at: [19.6, 2.4, 1.55], tells: 'It is open on top, for coal.' },
      { name: 'Boxcar', hue: 'orange', of: ['boxcar'], at: [34.2, 2.9, 1.55], tells: 'It keeps boxes dry.' },
      { name: 'Tank car', hue: 'pink', of: ['tank-wagon'], at: [48.8, 2.9, 1.42], tells: 'It carries things that pour.' },
      { name: 'Containers', hue: 'amber', of: ['containers'], at: [63.4, 3.0, 1.28], tells: 'They come from ships and trucks.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels', 'trucks'], at: [-6.9, 0.5, 1.16], tells: 'They roll along the rails.' },
    ],
  },
  inside: {
    says: 'Look inside the cars. There is coal, then boxes, then oil. Strong hooks join the cars together.',
    build: () => { const m = build(); inside(m); return without(m, 'track'); },
    shows: [
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [2.7, 3.3, 0.7], tells: 'It makes the power to pull.' },
      { name: 'Hook', hue: 'cyan', of: [coupling], at: [12.0, 0.95, 0.13], tells: 'It joins one car to the next.' },
      { name: 'Coal', hue: 'purple', of: ['coal', coalOn], at: [19.6, 2.4, 1.3], tells: 'It is black rock that burns.' },
      { name: 'Boxes', hue: 'orange', of: ['crates'], at: [34.2, 2.9, 1.2], tells: 'They hold things for shops.' },
      { name: 'Oil', hue: 'pink', of: ['oil'], at: [48.8, 2.6, 1.3], tells: 'It pours like thick, dark water.' },
    ],
  },
};
