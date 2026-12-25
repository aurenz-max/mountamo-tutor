/** A red alarm clock. Decimetres divided by two. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';
import { gear } from '../../kit/workings.mjs';

export const view = { from: [-1.8, 1.9, 8.6], to: [0, 1.32, 0], fov: 23, size: 850 };
const red = paint('#bf1420', 0.75), steel = paint('#a5b0bd', 0.85), face = paint('#e2e4e6', 0.3), ink = paint('#1b222d', 0.2);

export function build(t = 0) {
  const m = new Model(), Y = 1.2, R = 1.0;
  m.part('legs', () => { for (const s of [-1, 1]) for (const z of [-0.2, 0.2]) m.hose({ pts: [[s * 0.5, 0.42, z * 0.6], [s * 0.72, 0.06, z]], r: 0.055, mat: steel, tag: 'leg' }); });
  m.part('bells', () => { for (const s of [-1, 1]) m.move(at(s * 0.5, Y + 0.92, 0, s * -28), () => { m.rod([0, -0.1, 0], [0, 0.2, 0], 0.04, steel, { tag: 'post' }); turned(m, smooth([[0.36, 0.12], [0.35, 0.2], [0.26, 0.36], [0.1, 0.44], [0.001, 0.45]], 22), { n: 48, mat: steel, over: ['post', 'hammer'], tag: 'bell' }); m.ball({ at: [0, 0.47, 0], r: 0.045, mat: steel, over: 'bell' }); }); m.rod([0, Y + 0.9, 0], [0, Y + 1.26, 0], 0.03, steel, { tag: 'hammer' }); m.box({ x: [-0.1, 0.1], y: [Y + 1.22, Y + 1.36], z: [-0.05, 0.05], bevel: 0.02, mat: steel, over: ['hammer', 'bell'], tag: 'hammer' }); });
  m.move(at(0, Y, 0).multiply(turnX(90)), () => {
    const o = ['leg', 'post', 'hammer', 'bell'];
    m.part('case', () => { turned(m, smooth([[0.7, -0.34], [0.9, -0.3], [R, -0.14], [R, 0.2], [0.96, 0.3], [0.88, 0.3], [0.85, 0.22]], 34), { n: 84, mat: red, over: o, tag: 'case' }); });
    const flat = (p, h, mat, tag, over) => m.keep({ faces: p.map(q => ({ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: q.map(([x, y]) => m.point([x, h, -y])) })), mat, tag, over: [...o, 'case', ...over], noShadow: true });
    m.part('face', () => { flat([circle(0.87, 72)], 0.225, face, 'face', []); const box = (a, r0, r1, w) => [[r0, -w], [r1, -w], [r1, w], [r0, w]].map(([r, d]) => [r * Math.sin(a) + d * Math.cos(a), r * Math.cos(a) - d * Math.sin(a)]).reverse(); flat(Array.from({ length: 60 }, (_, i) => i).filter(i => i % 5).map(i => box((i / 60) * 2 * Math.PI, 0.78, 0.82, 0.006)), 0.228, ink, 'marks', ['face']); flat(Array.from({ length: 12 }, (_, i) => box((i / 12) * 2 * Math.PI, i % 3 ? 0.7 : 0.62, 0.82, i % 3 ? 0.018 : 0.032)), 0.228, ink, 'hours', ['face']);
      // The hands show ten past ten, and the red one ticks once round.
      const hand = (a, L, w, h, mat, tag, over) => m.move(turnY(-a), () => m.ext({ pts: [[-w, -0.12], [w, -0.12], [w * 0.8, L * 0.8], [0, L], [-w * 0.8, L * 0.8]].map(([x, y]) => [x, y]), axis: 'y', from: h, to: h + 0.02, mat, tag, over: [...o, 'case', 'face', 'marks', 'hours', ...over] })), tick = Math.floor(t * 12 + 1e-6) + Math.min(1, ((t * 12 + 1e-6) % 1) * 3) - 1;
      hand(305, 0.42, 0.042, 0.24, ink, 'h1', []); hand(60, 0.64, 0.032, 0.27, ink, 'h2', ['h1']); hand(180 + tick * 30, 0.7, 0.012, 0.3, paint('#d01a26', 0.4), 'h3', ['h1', 'h2']); m.lathe({ line: [[0.06, 0.3], [0.06, 0.34], [0.03, 0.36]], n: 24, mat: steel, over: [...o, 'case', 'face', 'marks', 'hours', 'h1', 'h2', 'h3'] }); });
  });
  return m;
}
export const motion = { seconds: 12, frames: 36, build };

// ── Views ────────────────────────────────────────────────────────────────────
/** A wound spring turns the gears, the balance wheel lets them go one tooth at a time, and that is the tick. */
function inside(m, t) {
  // Every gear goes on by one tooth at each tick, twelve in all, so each ends with a hole where another one was.
  const beat = (t ?? 0) * 12 + 1e-6, teeth = t === undefined ? 0 : Math.floor(beat) + Math.min(1, (beat % 1) * 3) - 1, by = (n, way) => way * teeth * (360 / n);
  const z = [-0.12, -0.04];
  gear(m, { x: -0.42, y: 0.92, r: 0.34, teeth: 36, z, arms: 6, deg: by(36, 1) }); gear(m, { x: 0, y: 1.2, r: 0.19, teeth: 18, z, arms: 3, turn: 1.6, deg: by(18, -1) }); gear(m, { x: 0.36, y: 0.98, r: 0.25, teeth: 24, z, arms: 4, deg: by(24, 1) }); gear(m, { x: 0.55, y: 1.36, r: 0.185, teeth: 18, z, arms: 3, turn: 2, deg: by(18, -1) });
  // The spring lets go a little all the time, and is wound up again at the end.
  const loose = through(t ?? 0, [[0, 0], [0.9, 0.9], [1, 0]]);
  m.part('spring', () => m.hose({ pts: Array.from({ length: 70 }, (_, i) => { const a = (i / 69) * 2 * Math.PI * 4, r = 0.05 + 0.2 * (i / 69), b = a + loose * (1 - i / 69); return [-0.42 + r * Math.cos(b), 0.92 + r * Math.sin(b), 0.03]; }), r: 0.011, mat: steel }));
  m.part('balance', () => { const rock = t === undefined ? undefined : 12, deg = rock ? 18 * Math.sin(2 * Math.PI * ((t * rock) % 1)) : 0; m.move(at(0.16, 1.72, 0, deg), () => { m.ext({ pts: circle(0.25, 48), holes: [circle(0.205, 44)], from: 0.0, to: 0.05, bevel: 0.01, mat: steel, convex: false }); for (const a of [20, 110]) m.move(at(0, 0, 0, a), () => m.box({ x: [-0.21, 0.21], y: [-0.018, 0.018], z: [0.01, 0.035], mat: steel, loop: rock })); m.ext({ pts: circle(0.045, 20), from: 0.035, to: 0.08, bevel: 0.01, mat: steel }); }); });
}
const hand = (deg, r, z) => [r * Math.sin(deg * Math.PI / 180), 1.2 + r * Math.cos(deg * Math.PI / 180), z], one = (t) => (s) => s.tag === t;
export const views = {
  topics: ['alarm clock', 'clock works', 'clocks work', 'clock work', 'inside a clock', 'clock ticks', 'clocks tick', 'clock gears', 'gears in a clock'],
  whole: { says: 'A clock tells you the time.' },
  parts: {
    says: 'The hands go round and point to the time. The bells ring to wake you up.',
    shows: [
      { name: 'Short hand', hue: 'pink', of: [one('h1')], at: hand(305, 0.3, 0.26), tells: 'It points to the hour.' },
      { name: 'Long hand', hue: 'cyan', of: [one('h2')], at: hand(60, 0.45, 0.29), put: [86, 32], tells: 'It points to the minutes.' },
      { name: 'Thin hand', hue: 'orange', of: [one('h3')], at: hand(150, 0.55, 0.31), put: [86, 88], tells: 'It counts the seconds.' },
      { name: 'Face', hue: 'blue', of: ['face'], at: hand(215, 0.5, 0.23), tells: 'It has marks for the hours.' },
      { name: 'Bells', hue: 'amber', of: ['bells'], at: [0.68, 2.36, 0.25], tells: 'They ring to wake you up.' },
      { name: 'Case', hue: 'purple', of: ['case', 'legs'], at: hand(255, 0.97, 0.15), tells: 'It keeps the inside safe.' },
    ],
  },
  inside: {
    says: 'You wind up the spring. As it unwinds, it turns the gears, and the gears move the hands.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 12, frames: 36, turn: 20, build: (t) => { const m = build(t); inside(m, t); return m; } },
    shows: [
      { name: 'Spring', hue: 'cyan', of: ['spring'], at: [-0.42, 0.72, 0.03], put: [8, 88], tells: 'It pushes the gears round.' },
      { name: 'Gears', hue: 'amber', of: ['gears'], at: [0.44, 0.86, -0.03], put: [90, 84], tells: 'They turn each other.' },
      { name: 'Balance wheel', hue: 'purple', of: ['balance'], at: [0.36, 1.82, 0.05], put: [98, 28], tells: 'It rocks to and fro: tick, tock.' },
      { name: 'Hands', hue: 'blue', of: [one('h1'), one('h2'), one('h3')], at: hand(305, 0.36, 0.26), put: [6, 42], tells: 'They show the time.' },
      { name: 'Hammer', hue: 'pink', of: [one('hammer')], at: [0, 2.5, 0.05], tells: 'It hits the bells to wake you.' },
    ],
  },
};
