/** A toy robot that waves. Decimetres. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { vertsOf } from '../../kit/solids.mjs';
import { battery, hoses, motor } from '../../kit/workings.mjs';

export const view = { from: [-2.2, 2.6, 9.5], to: [0, 1.5, 0], fov: 23, size: 850 };
const blue = paint('#1763b8', 0.55), steel = { color: '#9aa5b4', metal: 1, gloss: 0.6 }, dark = paint('#1d2738', 0.4), white = paint('#d5dbe3', 0.5);

export function build(t = 0) {
  const m = new Model(), wave = 125 + 18 * Math.sin(4 * Math.PI * t), o = (over, tag) => ({ over, tag });
  m.part('legs', () => { for (const s of [-1, 1]) { m.box({ x: [s * 0.36 - 0.24, s * 0.36 + 0.24], y: [0, 0.2], z: [-0.25, 0.4], r: 0.05, bevel: 0.04, mat: blue, tag: 'foot' }); for (let i = 0; i < 4; i++) turned2(s * 0.36, 0.2 + i * 0.09); } });
  function turned2(x, y) { m.move(at(x, y, 0), () => m.lathe({ line: [[0.12, 0], [0.16, 0.03], [0.16, 0.06], [0.12, 0.09]], n: 28, mat: steel, over: 'foot', tag: 'leg' })); }
  const arm = (s, deg, tag) => m.move(at(s * 0.78, 1.38, 0, deg), () => {
    m.ball({ at: [0, 0, 0], r: 0.17, mat: paint('#7d8897', 0.5), ...o(['body'], tag) });
    for (let i = 0; i < 5; i++) m.move(at(0, -0.24 - i * 0.1, 0), () => m.lathe({ line: [[0.09, 0], [0.12, 0.03], [0.12, 0.07], [0.09, 0.1]], n: 26, mat: steel, ...o(['body', 'foot'], tag) }));
    m.box({ x: [-0.13, 0.13], y: [-0.92, -0.64], z: [-0.14, 0.14], r: 0.05, bevel: 0.03, mat: blue, ...o(['body', 'foot', tag], `${tag}hand`) });
    for (const k of [-1, 1]) m.ext({ pts: k > 0 ? [[0.03, -0.9], [0.13, -0.9], [0.17, -1.05], [0.07, -1.2], [0.03, -1.17], [0.08, -1.05]].reverse() : [[-0.03, -0.9], [-0.08, -1.05], [-0.03, -1.17], [-0.07, -1.2], [-0.17, -1.05], [-0.13, -0.9]].reverse(), from: -0.06, to: 0.06, bevel: 0.015, mat: steel, over: ['body', 'foot', `${tag}hand`] });
  });
  m.part('body', () => {
    m.box({ x: [-0.66, 0.66], y: [0.56, 1.62], z: [-0.42, 0.42], r: 0.12, bevel: 0.05, mat: blue, ...o(['leg', 'foot'], 'body') });
    m.box({ x: [-0.46, 0.46], y: [0.72, 1.42], z: [0.42, 0.46], r: 0.06, bevel: 0.015, mat: white, ...o('body', 'panel') });
    const on = (p, mat, width) => m.paint({ p: p.map(q => [...q, 0.46]), n: [0, 0, 1], mat, width }); on(round(rect(-0.36, 0.8, 0.36, 0.98), 0.03), dark); for (let i = 0; i < 6; i++) on(rect(-0.32 + i * 0.11, 0.83, -0.24 + i * 0.11, 0.95), { color: i < 4 ? '#2fbf6a' : '#32506a', glow: i < 4 ? 0.6 : 0, gloss: 0.3 });
    ['#e0202f', '#e8b010', '#1f8fe0'].forEach((c, i) => { m.ball({ at: [-0.24 + i * 0.24, 1.2, 0.47], r: 0.075, mat: { color: c, glow: 0.35, gloss: 0.8 }, over: ['panel', 'body'], tag: 'light' }); });
  });
  m.part('neck', () => m.move(at(0, 1.62, 0), () => m.lathe({ line: [[0.2, 0], [0.24, 0.04], [0.2, 0.08], [0.24, 0.12], [0.2, 0.16]], n: 32, mat: steel, ...o('body', 'neck') })));
  m.part('head', () => {
    m.box({ x: [-0.62, 0.62], y: [1.78, 2.66], z: [-0.4, 0.4], r: 0.16, bevel: 0.06, mat: white, ...o(['neck', 'body'], 'head') });
    m.box({ x: [-0.48, 0.48], y: [1.9, 2.54], z: [0.4, 0.43], r: 0.12, bevel: 0.012, mat: dark, ...o(['head', 'body'], 'face') });
    for (const s of [-1, 1]) { m.paint({ p: circle(0.115, 28, s * 0.22, 2.3).map(q => [...q, 0.43]), n: [0, 0, 1], mat: { color: '#3fd0ff', glow: 1, gloss: 0.2 } }); m.paint({ p: circle(0.04, 16, s * 0.22 - 0.035, 2.34).map(q => [...q, 0.43]), n: [0, 0, 1], mat: { color: '#ffffff', glow: 1, gloss: 0 } }); }
    m.paint({ p: Array.from({ length: 13 }, (_, i) => { const a = Math.PI + (i / 12) * Math.PI; return [0.2 * Math.cos(a), 2.1 + 0.11 * Math.sin(a), 0.43]; }), n: [0, 0, 1], mat: { color: '#3fd0ff', glow: 1, gloss: 0 }, width: 0.04 });
    for (const s of [-1, 1]) m.move(at(s * 0.62, 2.22, 0).multiply(at(0, 0, 0, s * -90)), () => m.lathe({ line: [[0.17, 0], [0.17, 0.06], [0.1, 0.1], [0.1, 0.13]], n: 30, mat: blue, over: s < 0 ? ['head', 'body'] : ['body'] }));
    m.rod([0, 2.66, 0], [0, 2.92, 0], 0.025, steel, { over: 'head', tag: 'rod' });
    for (const b of [0, 1]) m.ball({ at: [0, 2.97, 0], r: 0.085, mat: b ? { color: '#7a1019', gloss: 0.7 } : { color: '#ff3040', glow: 0.8, gloss: 0.7 }, over: ['rod', 'head'], blink: b });
  });
  m.part('arms', () => { arm(-1, -10, 'left'); arm(1, wave, 'right'); });
  return m;
}
export const motion = { seconds: 2.4, frames: 24, build };

// ── Views ────────────────────────────────────────────────────────────────────
/** A small computer in its head sends signals down wires to the motors in its shoulders and hips. */
function inside(m) {
  m.part('brain', () => { m.box({ x: [-0.34, 0.34], y: [2.0, 2.5], z: [-0.06, 0.0], bevel: 0.012, r: 0.03, mat: dark }); m.box({ x: [-0.15, 0.15], y: [2.12, 2.4], z: [0.0, 0.07], bevel: 0.015, r: 0.02, mat: steel }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) m.box({ x: s > 0 ? [0.15, 0.23] : [-0.23, -0.15], y: [2.14 + i * 0.053, 2.16 + i * 0.053], z: [0.01, 0.03], mat: steel }); });
  battery(m, { x: [-0.4, 0.4], y: [0.66, 0.94], z: [-0.18, 0.18], cells: 4 });
  for (const s of [-1, 1]) { motor(m, { from: [s * 0.62, 1.38, 0], to: [s * 0.24, 1.38, 0], r: 0.15, ribs: 3, part: 'motors' }); motor(m, { from: [s * 0.36, 0.34, 0], to: [s * 0.36, 0.55, 0], r: 0.11, ribs: 2, part: 'motors' }); }
  hoses(m, 'wires', [[[0, 2.0, 0.02], [0, 1.8, 0.05], [0, 1.6, 0.05], [0, 1.38, 0.08], [0, 1.1, 0.05], [0, 0.96, 0.05]], ...[-1, 1].flatMap(s => [[[0, 1.42, 0.08], [s * 0.1, 1.46, 0.1], [s * 0.24, 1.4, 0.06]], [[s * 0.24, 0.98, 0], [s * 0.5, 0.92, 0.1], [s * 0.5, 0.66, 0.1], [s * 0.4, 0.52, 0.08]]])], 0.022);
}
const antenna = (s) => s.part === 'head' && Math.min(...vertsOf(s).map(p => p[1])) > 2.65, lamps = (s) => s.tag === 'light';
export const views = {
  whole: { says: 'A robot is a machine that can move and do jobs.' },
  parts: {
    says: 'It has a head, a body, arms and legs, just like you.',
    shows: [
      { name: 'Antenna', hue: 'pink', of: [antenna], at: [0, 2.95, 0.05], tells: 'It listens for messages.' },
      { name: 'Buttons', hue: 'amber', of: [lamps], at: [0.24, 1.2, 0.54], put: [96, 62], tells: 'They tell the robot what to do.' },
      { name: 'Head', hue: 'blue', of: ['head', 'neck'], at: [-0.52, 2.45, 0.41], tells: 'It holds the robot’s eyes.' },
      { name: 'Body', hue: 'purple', of: ['body'], at: [-0.5, 0.66, 0.42], tells: 'It holds the motors and battery.' },
      { name: 'Arms', hue: 'orange', of: ['arms'], at: [-0.88, 0.6, 0.15], tells: 'They wave and pick things up.' },
      { name: 'Legs', hue: 'cyan', of: ['legs'], at: [0.45, 0.1, 0.4], tells: 'They walk along.' },
    ],
  },
  inside: {
    says: 'The computer in its head is like a brain. It tells the motors to move, and the battery gives them power.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Computer', hue: 'amber', of: ['brain'], at: [0.05, 2.3, 0.07], put: [92, 20], tells: 'It is the robot’s brain.' },
      { name: 'Wires', hue: 'cyan', of: ['wires'], at: [0.0, 1.62, 0.06], put: [92, 42], tells: 'They carry messages and electricity.' },
      { name: 'Motors', hue: 'purple', of: ['motors'], at: [-0.42, 1.42, 0.15], put: [-6, 34], tells: 'They move the arms and legs.' },
      { name: 'Battery', hue: 'orange', of: ['battery'], at: [0.2, 0.76, 0.19], put: [96, 80], tells: 'It holds the electricity.' },
    ],
  },
};
