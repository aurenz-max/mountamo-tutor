/** A telescope with a lens at its front, on a wooden tripod, pointing up to the left. Centimetres; it stands on y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { without } from '../../kit/workings.mjs';

export const view = { from: [-150, 175, 330], to: [-4, 88, 0], fov: 30, size: 1000 };
const white = paint('#e6ebf2', 0.7), blue = paint('#2458a8', 0.65), wood = paint('#b0713a', 0.45), dark = paint('#232c3a', 0.5), brass = { color: '#dba63c', metal: 1, gloss: 0.8 }, glass = { color: '#7cc7ee', gloss: 1, clear: true };
const TOP = [0, 122], DEG = -34, R = 8.4;
/** Along the tube: x = 0 is the mount, the sky is at -x. */
const tilted = (m, fn) => m.move(at(...TOP, 0, DEG), fn);
const P = (x, y, z = 0) => { const a = DEG * Math.PI / 180; return [TOP[0] + x * Math.cos(a) - y * Math.sin(a), TOP[1] + x * Math.sin(a) + y * Math.cos(a), z]; };
const bar = (m, a, b, r, mat, more) => m.rod([a, 0, 0], [b, 0, 0], r, mat, { n: 44, ...more });

export function build() {
  const m = new Model();
  const foot = (deg) => [44 * Math.cos(deg * Math.PI / 180), 44 * Math.sin(deg * Math.PI / 180)], legs = [270, 160, 20].map(foot);
  m.part('legs', () => {
    for (const [x, z] of legs) { const p = (k) => [x * (0.09 + 0.91 * k), 104 * (1 - k) + 2 * k, z * (0.09 + 0.91 * k)]; m.rod(p(0), p(0.56), 2.6, wood, { n: 16, bevel: 0.4 }); m.rod(p(0.56), p(0.6), 3.3, brass, { n: 20, bevel: 0.4 }); m.rod(p(0.6), p(0.98), 1.9, wood, { n: 16 }); m.rod(p(0.98), p(1.0), 2.3, dark, { n: 16 }); }
  });
  m.part('mount', () => { m.rod([0, 103, 0], [0, 107, 0], 7, brass, { n: 36, bevel: 0.8 }); m.rod([0, 107, 0], [0, 112.6, 0], 3.4, dark, { n: 28 }); });
  m.part('tube', () => tilted(m, () => { for (const [a, b] of [[-46, -6], [-3, 5], [8, 38]]) bar(m, a, b, R, white); for (const x of [-6, 5]) bar(m, x, x + 3, R + 0.7, dark); }));
  m.part('hood', () => tilted(m, () => { bar(m, -70, -46, 10.6, blue, { bevel: 0.7 }); m.ext({ pts: circle(9.3, 44), axis: 'x', from: -70.2, to: -70.05, mat: glass }); }));
  m.part('focus', () => tilted(m, () => { bar(m, 38, 41, R + 0.7, blue, { bevel: 0.5 }); bar(m, 41, 53, 4.2, dark); for (const s of [-1, 1]) m.rod([46, -4.6, s * 1], [46, -4.6, s * 7], 2.6, brass, { n: 24, bevel: 0.4 }); }));
  m.part('eyepiece', () => tilted(m, () => { m.box({ x: [53, 62], y: [-4.6, 4.6], z: [-4.6, 4.6], bevel: 0.8, mat: dark }); m.rod([57.5, 4.6, 0], [57.5, 13, 0], 3, M.steel, { n: 28 }); m.rod([57.5, 13, 0], [57.5, 18, 0], 4, dark, { n: 28, bevel: 0.7 }); }));
  m.part('finder', () => tilted(m, () => { for (const x of [18, 28]) m.box({ x: [x, x + 1.6], y: [9, 12], z: [-1, 1], mat: dark }); m.rod([10, 14.4, 0], [36, 14.4, 0], 2.3, blue, { n: 28, bevel: 0.3 }); m.rod([6, 14.4, 0], [10, 14.4, 0], 3, dark, { n: 28, bevel: 0.4 }); m.rod([36, 14.4, 0], [39, 14.4, 0], 2.8, dark, { n: 28, bevel: 0.4 }); }));
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
const LIGHT = { color: '#ffd34d', glow: 1, gloss: 0.3 };
/** Light comes in wide, the big lens bends it to a point, a mirror turns it up, and the small lens makes the picture big. */
function inside(m) {
  tilted(m, () => {
    const lens = (x, r, w) => m.move(at(x, 0, 0, 90), () => m.lathe({ line: [[0, -w], [r * 0.5, -w * 0.72], [r * 0.85, -w * 0.25], [r, 0], [r * 0.85, w * 0.25], [r * 0.5, w * 0.72], [0, w]], mat: M.steel, n: 44 }));
    m.part('light', () => { for (const y of [-6.4, 0, 6.4]) { m.rod([-96, y, 0], [-51, y, 0], 0.75, LIGHT, { n: 10 }); m.rod([-43.5, y * 0.97, 0], [56.5, y * 0.1, 0], 0.75, LIGHT, { n: 10 }); } m.rod([57.5, 2.2, 0], [57.5, 12.6, 0], 0.75, LIGHT, { n: 10 }); });
    m.part('big-lens', () => lens(-47, 8.1, 3));
    m.part('mirror', () => m.move(at(58.6, -1, 0, 45), () => m.box({ x: [-5, 5], y: [-0.9, 0], z: [-3.8, 3.8], bevel: 0.2, mat: M.steel })));
    m.part('small-lens', () => m.move(at(57.5, 15, 0), () => m.lathe({ line: [[0, -1.7], [1.8, -1.2], [3.2, 0], [1.8, 1.2], [0, 1.7]], mat: M.steel, n: 32 })));
  });
}
export const views = {
  whole: { says: 'A telescope helps you see things that are very far away, like the moon.' },
  parts: {
    says: 'Point the wide end at the sky. Look into the small end with your eye.',
    shows: [
      { name: 'Front', hue: 'blue', of: ['hood'], at: P(-58, 0, 10.6), tells: 'It points at the sky.' },
      { name: 'Tube', hue: 'cyan', of: ['tube'], at: P(-24, 0, R), tells: 'It keeps other light out.' },
      { name: 'Finder', hue: 'pink', of: ['finder'], at: P(24, 14.4, 2.3), tells: 'It helps you aim.' },
      { name: 'Eyepiece', hue: 'amber', of: ['eyepiece'], at: P(57.5, 15.5, 4), tells: 'It is where you look.' },
      { name: 'Focus knob', hue: 'purple', of: ['focus'], at: P(46, -4.6, 7), tells: 'It makes the picture sharp.' },
      { name: 'Tripod', hue: 'orange', of: ['legs', 'mount'], at: [23, 55, 8], tells: 'It holds the telescope still.' },
    ],
  },
  inside: {
    says: 'The big lens gathers light and bends it to a point. The small lens makes the picture look big.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Light', hue: 'amber', of: ['light'], at: P(-84, 0, 0.7), tells: 'It comes from the moon and stars.' },
      { name: 'Big lens', hue: 'cyan', of: ['big-lens'], at: P(-47, 3, 6), tells: 'It gathers lots of light.' },
      { name: 'Mirror', hue: 'purple', of: ['mirror'], at: P(57, -3, 3.8), tells: 'It turns the light up to you.' },
      { name: 'Small lens', hue: 'pink', of: ['small-lens'], at: P(57.5, 15, 3), tells: 'It makes the picture look big.' },
    ],
  },
};
