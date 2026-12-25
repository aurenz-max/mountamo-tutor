/** A blue ballpoint pen with a steel clip and tip. Centimetres. */
import { Model, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';
import { flow } from '../../kit/workings.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-2, 9, 9], to: [0, 0.4, 0], fov: 38, size: 1000 };
const blue = paint('#114fae', 0.75), grip = paint('#141a26', 0.3), ink = paint('#1546c0', 0.4), N = 36;

const LINE = smooth([[-4.0, 0.02, 2.5], [-3.4, 0.02, 3.3], [-2.7, 0.02, 2.3], [-2.0, 0.02, 3.3], [-1.3, 0.02, 2.3], [-0.6, 0.02, 3.3], [0.1, 0.02, 2.3], [0.8, 0.02, 3.2], [1.6, 0.02, 2.6]], 40);

/** `out`: how far the button stands out. The line is left off when it is drawn bit by bit. */
export function build({ out = 0, line = true } = {}) {
  const m = new Model(), turned = (line, mat, more) => mesh(m, line.map(([x, r]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI; return [x, 0.52 + Math.max(1e-4, r) * Math.cos(a), Math.max(1e-4, r) * Math.sin(a)]; })), { mat, ...more });
  m.move(turnY(32), () => {
    m.part('tip', () => turned(smooth([[-4.62, 0.03], [-4.55, 0.07], [-4.4, 0.09], [-4.36, 0.15], [-3.6, 0.36]], 20), M.chrome, { over: 'grip', tag: 'tip' }));
    m.part('grip', () => turned(Array.from({ length: 41 }, (_, i) => { const x = -3.6 + (i / 40) * 2.2; return [x, 0.35 + 0.07 * ((x + 3.6) / 2.2) + (x < -1.7 && x > -3.3 ? 0.006 * Math.sign(Math.sin(x * 14)) : 0)]; }), grip, { over: 'barrel', tag: 'grip' }));
    m.part('barrel', () => turned([[-1.4, 0.001], [-1.4, 0.44], ...smooth([[-1.36, 0.465], [-1.2, 0.47], [1.2, 0.47], [3.6, 0.43], [3.7, 0.41]], 30)], blue, { over: ['top', 'button'], tag: 'barrel' }));
    m.part('band', () => turned([[0.92, 0.485], [1.08, 0.485]], M.chrome, { over: 'barrel', tag: 'band' }));
    m.part('button', () => { turned(smooth([[3.7, 0.4], [3.72, 0.44], [3.85, 0.43], [3.95, 0.3]], 12), M.chrome, { over: 'button', tag: 'top' }); turned(smooth([[3.9, 0.2], [4.5, 0.2], [4.6, 0.16], [4.62, 0.001]], 14).map(([x, r]) => [x + out, r]), blue, { tag: 'button' }); });
    m.part('clip', () => tube(m, smooth([[3.72, 0.93, 0.2], [3.6, 1.12, 0.28], [2.6, 1.1, 0.26], [1.6, 1.02, 0.22], [1.35, 1.06, 0.24]], 26), 0.13, M.chrome, { up: [0, 1, 0.3], flat: 0.35, over: ['barrel', 'band', 'top'] }));
  });
  // The line it has just drawn.
  if (line) m.part('ink', () => m.hose({ pts: LINE, r: 0.07, mat: ink, noShadow: true }));
  return m;
}

/** The ink tube with the tiny ball at its end, the spring round it, and the rod from the button. */
function inside(m, out = 0) {
  const at2 = (x) => [x, 0.52, 0], go = (x) => at2(x + out), metal = { color: '#c3ccd8', metal: 1, gloss: 0.7 };
  m.move(turnY(32), () => {
    m.part('refill', () => { m.rod(go(-3.9), go(2.5), 0.17, ink, { n: 28, bevel: 0.02, tag: 'tube' }); m.rod(go(-4.45), go(-3.9), 0.07, ink, { n: 20, tag: 'nib' }); });
    m.part('ball', () => m.ball({ at: go(-4.54), r: 0.1, mat: metal, over: 'nib' }));
    m.part('spring', () => coil(m, at2(-3.85), go(-2.2), 0.25, 8, 0.035, metal, { over: 'tube' }));
    m.part('rod', () => { m.rod(go(2.5), go(2.75), 0.24, metal, { n: 28, bevel: 0.02 }); m.rod(go(2.75), go(4.5), 0.15, metal, { n: 28, bevel: 0.02 }); });
  });
}

/** A click draws the tip in, another pushes it out. Then ink runs down to the ball, and the line grows. */
function write(t) {
  const out = through(t, [[0.08, 0], [0.14, 0.55], [0.26, 0.55], [0.33, -0.08], [0.38, 0]]), m = build({ out, line: false }), n = 13;
  inside(m, out);
  m.move(turnY(32), () => flow(m, 'refill', [[2.3, 0.67, 0.09], [-3.85, 0.67, 0.09], [-4.4, 0.58, 0.05]], { t, during: [0.36, 0.98], full: true, takes: 0.5, gap: 0.8, r: 0.07, over: ['tube', 'nib'] }));
  m.part('ink', () => { for (let i = 0; i < n; i++) m.hose({ pts: LINE.slice(i * 3, i * 3 + 4), r: 0.07, mat: ink, noShadow: true, when: [+(0.42 + (0.5 * i) / n).toFixed(4), 0.1] }); });
  return m;
}
export const views = {
  topics: ['ink pen', 'pen works', 'pens work', 'pen writes', 'ballpoint', 'ballpoint pen'],
  whole: { says: 'A pen puts ink on paper.' },
  parts: {
    says: 'Click the button. Hold the grip. The tip writes.',
    shows: [
      { name: 'Button', hue: 'amber', of: ['button'], tells: 'It pushes the tip out.', at: [3.86, 0.54, -2.13] },
      { name: 'Clip', hue: 'pink', of: ['clip'], tells: 'It holds the pen in a pocket.', at: [1.53, 0.7, -1] },
      { name: 'Barrel', hue: 'blue', of: ['barrel'], tells: 'It holds the ink inside.', at: [-0.45, -0.08, -0.27] },
      { name: 'Grip', hue: 'purple', of: ['grip'], tells: 'It is where your fingers go.', at: [-1.46, 0.82, 1.18] },
      { name: 'Tip', hue: 'orange', of: ['tip'], tells: 'It touches the paper.', at: [-3.2, 0.75, 2.21] },
      { name: 'Ink line', hue: 'cyan', of: ['ink'], tells: 'It is the mark the pen makes.', at: [-3.47, -0.58, 2.91] },
    ],
  },
  inside: {
    says: 'Ink runs down the tube to a tiny ball. The ball rolls on the paper and paints it with ink.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 8, frames: 64, build: write },
    shows: [
      { name: 'Ink tube', hue: 'blue', of: ['refill'], tells: 'It is full of ink.', at: [-1.59, 0.74, 1.19] },
      { name: 'Ball', hue: 'pink', of: ['ball'], tells: 'It rolls ink onto the paper.', at: [-3.84, 0.52, 2.41] },
      { name: 'Spring', hue: 'purple', of: ['spring'], tells: 'It pulls the tip back in.', at: [-2.15, 0.63, 1.6] },
      { name: 'Push rod', hue: 'amber', of: ['rod'], tells: 'It moves when you click the button.', at: [2.47, 0.44, -1.61] },
      { name: 'Ink line', hue: 'cyan', of: ['ink'], tells: 'It is the ink the ball rolled out.', at: [-3.47, -0.58, 2.91] },
    ],
  },
};
