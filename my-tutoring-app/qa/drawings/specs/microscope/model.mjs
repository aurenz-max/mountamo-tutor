/** A school microscope, 36 cm tall, seen from its side with the arm at the right. Centimetres; it stands on y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';

export const view = { from: [-42, 40, 74], to: [0.6, 17.6, 0], fov: 28, size: 900 };
const white = paint('#e4eaf1', 0.7), blue = paint('#2a5fae', 0.65), dark = paint('#252e3d', 0.5), glass = { color: '#8fd3f2', gloss: 1, clear: true }, X = -3;
const up = (m, line, mat, more) => m.move(at(X, 0), () => m.lathe({ line, mat, n: 40, ...more }));

export function build() {
  const m = new Model();
  m.part('base', () => { m.ext({ pts: round([[-10, -6], [-7, -7.5], [9, -6.5], [10, -5], [10, 5], [9, 6.5], [-7, 7.5], [-10, 6]], 2), axis: 'y', from: 0, to: 3, bevel: 0.6, mat: blue }); });
  m.part('lamp', () => { up(m, [[3.4, 3], [3.2, 4.6], [2.7, 5.2]], dark); up(m, [[2.3, 5.2], [2.3, 5.4]], M.lamp); });
  m.part('arm', () => m.ext({ pts: round([[5.2, 3], [9.6, 3], [9.8, 14], [9.4, 24], [7, 28.4], [0.2, 28.4], [0.2, 24.2], [4.6, 24.2], [5.8, 21.5], [5.4, 13]], [0, 0, 3, 3, 3, 0.4, 0.4, 2, 2, 3]), from: -2.3, to: 2.3, bevel: 0.6, mat: white, convex: false }));
  m.part('stage', () => { m.box({ x: [-9, 5], y: [11.4, 12.4], z: [-6, 6], bevel: 0.25, r: 0.3, mat: dark, tag: 'stage' }); });
  m.part('slide', () => { m.box({ x: [-7.4, 1.4], y: [12.4, 12.62], z: [-1.5, 1.5], bevel: 0.05, mat: glass, over: 'stage', tag: 'slide' }); m.ext({ pts: circle(1, 24, X, 0), axis: 'y', from: 12.62, to: 12.7, mat: paint('#c04f8f', 0.3), over: ['stage', 'slide'] }); for (const z of [-3.4, 3.4]) m.box({ x: [-6.6, 0.6], y: [12.4, 12.7], z: [z - 0.35, z + 0.35], bevel: 0.08, mat: M.steel, over: 'stage' }); });
  m.part('lenses', () => {
    up(m, [[1.0, 15], [1.0, 15.4], [1.35, 16.1], [1.35, 20.4]], M.steel); up(m, [[1.42, 18.2], [1.42, 18.7]], paint('#e2b13c', 0.5));
    for (const [s, len] of [[-1, 3.6], [1, 2.8]]) m.move(at(X + s * 2.2, 21.2, 0, s * 38), () => m.lathe({ line: [[0.85, -len - 0.6], [1.2, -len], [1.2, 0]], mat: M.steel, n: 32 }));
    up(m, [[2.0, 20.4], [3.2, 21.4], [3.3, 22.4], [2.4, 23]], dark);
  });
  m.part('tube', () => { up(m, [[2.4, 23], [2.6, 23.2], [2.6, 29.6], [2.1, 30]], white); up(m, [[1.8, 30], [1.8, 33]], M.steel); });
  m.part('eyepiece', () => { up(m, [[2.35, 33], [2.45, 33.3], [2.45, 35.8], [2.1, 36.2]], dark); up(m, [[1.6, 36.2], [1.6, 36.3]], glass); });
  m.part('knobs', () => { m.rod([7.5, 8.6, 2.3], [7.5, 8.6, 4.4], 2.4, dark, { n: 36, bevel: 0.3 }); m.rod([7.5, 8.6, 4.4], [7.5, 8.6, 5.8], 1.3, M.steel, { n: 28, bevel: 0.25 }); m.rod([7.5, 8.6, -4.4], [7.5, 8.6, -2.3], 2.4, dark, { n: 36, bevel: 0.3 }); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
const LIGHT = { color: '#ffd34d', glow: 1, gloss: 0.3 };
/** Light from the lamp goes up through the thing on the slide, then through a lens at each end of the tube. */
function inside(m) {
  const lens = (y, r, w) => m.move(at(X, y), () => m.lathe({ line: [[0, -w], [r * 0.6, -w * 0.65], [r, 0], [r * 0.6, w * 0.65], [0, w]], mat: M.steel, n: 36 }));
  m.part('bulb', () => { m.move(at(X, 2.2), () => m.lathe({ line: [[0.9, -1.4], [0.9, -0.2], [1.5, 0.7], [1.6, 1.4], [1.1, 2.3], [0, 2.6]], mat: M.lamp, n: 32 })); });
  m.part('light', () => { up(m, [[1.7, 5.5], [0.6, 11.3]], LIGHT); up(m, [[0.35, 12.8], [0.75, 15.5]], LIGHT); up(m, [[0.75, 17.1], [1.5, 32.4]], LIGHT); });
  m.part('small-lens', () => lens(16.3, 1.25, 0.65));
  m.part('top-lens', () => lens(33.6, 2.2, 0.95));
}
export const views = {
  whole: { says: 'A microscope makes tiny things look big.' },
  parts: {
    says: 'Put something tiny on the slide. Look in the top, and turn the knob until it is sharp.',
    shows: [
      { name: 'Eyepiece', hue: 'amber', of: ['eyepiece'], at: [X, 34.6, 2.45], tells: 'It is where you look.' },
      { name: 'Lenses', hue: 'cyan', of: ['lenses'], at: [X, 17, 1.35], put: [2, 47], tells: 'They make tiny things look big.' },
      { name: 'Slide', hue: 'pink', of: ['slide'], at: [-6.4, 12.6, 1], tells: 'It holds the tiny thing.' },
      { name: 'Lamp', hue: 'orange', of: ['lamp'], at: [X - 0.5, 4.2, 3.2], tells: 'It shines light up from below.' },
      { name: 'Knob', hue: 'purple', of: ['knobs'], at: [7.5, 8.6, 5.8], tells: 'It makes the picture sharp.' },
      { name: 'Arm', hue: 'blue', of: ['arm', 'tube', 'base'], at: [7.8, 19, 2.3], tells: 'It is where you hold it.' },
    ],
  },
  inside: {
    says: 'Light shines up through the tiny thing. Two lenses make it look bigger and bigger.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Top lens', hue: 'purple', of: ['top-lens'], at: [X + 1, 33.6, 1.6], tells: 'It makes the picture bigger again.' },
      { name: 'Light', hue: 'amber', of: ['light'], at: [X, 25, 1.1], tells: 'It carries the picture to your eye.' },
      { name: 'First lens', hue: 'cyan', of: ['small-lens'], at: [X - 0.6, 16.3, 1], tells: 'It makes the tiny thing look big.' },
      { name: 'Slide', hue: 'pink', of: ['slide'], at: [-6.4, 12.6, 1], tells: 'It holds the tiny thing.' },
      { name: 'Lamp', hue: 'orange', of: ['bulb'], at: [X, 3, 1.5], tells: 'It makes the light.' },
    ],
  },
};
