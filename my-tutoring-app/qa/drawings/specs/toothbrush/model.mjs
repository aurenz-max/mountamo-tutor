/** A blue toothbrush with toothpaste. Centimetres divided by three. */
import { Model, rect, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 3.8, 7.6], to: [0, 0.3, 0], fov: 24, size: 950 };
const blue = { color: '#1a78cc', gloss: 0.7 }, grip = { color: '#d5dbe3', gloss: 0.4 }, hair = [paint('#dfe4ea', 0.1), paint('#2f9ad8', 0.1)];

export function build() {
  const m = new Model();
  m.move(turnY(16), () => {
    m.part('handle', () => { const pts = smooth([[2.0, 0.14, 0], [1.2, 0.2, 0], [0.4, 0.16, 0], [-0.3, 0.14, 0], [-0.8, 0.2, 0], [-1.2, 0.24, 0]], 40); tube(m, pts, (u) => 0.13 + 0.05 * Math.sin(Math.PI * Math.min(1, u * 1.5)) ** 2 - 0.045 * Math.max(0, u - 0.55), blue, { n: 26, up: [0, 1, 0], flat: 0.75, tag: 'handle' }); for (let i = 0; i < 7; i++) { const x = 1.45 - i * 0.12; tube(m, Array.from({ length: 9 }, (_, k) => { const a = (k / 8) * Math.PI; return [x, 0.185 + 0.142 * Math.sin(a), 0.155 * Math.cos(a)]; }), 0.024, grip, { n: 8, up: [1, 0, 0], over: 'handle', noShadow: true }); } });
    m.part('head', () => m.ext({ pts: round(rect(-2.05, -0.19, -1.05, 0.19), 0.16), axis: 'y', from: 0.17, to: 0.29, bevel: 0.03, mat: blue, over: 'handle', tag: 'head' }));
    m.part('bristles', () => { const all = ['head', 'handle']; for (let r = 0; r < 4; r++) for (let c = 0; c < 10; c++) { const x = -1.98 + c * 0.095, z = -0.13 + r * 0.087; m.rod([x, 0.29, z], [x + 0.005, 0.66 + 0.02 * Math.sin(c * 1.4), z], 0.042, hair[r === 1 || r === 2 ? 0 : 1], { n: 10, over: r ? [...all, `row${r - 1}`] : all, tag: `row${r}` }); } });
    m.part('paste', () => { const o = { over: ['head', 'handle', 'row0', 'row1', 'row2', 'row3'] }, line = (dz, dy) => smooth([[-1.98, 0.72, 0], [-1.7, 0.8, 0.02], [-1.45, 0.76, -0.02], [-1.22, 0.82, 0], [-1.05, 0.95, 0], [-1.12, 1.02, 0]], 40).map(([x, y, z], i) => [x, y + dy, z + dz]); tube(m, line(0, 0), (u) => 0.13 * Math.min(1, (1 - u) * 5 + 0.12), { color: '#dfe6ee', gloss: 0.6 }, { n: 22, up: [0, 0, 1], ...o, tag: 'paste' }); tube(m, line(0.09, 0.055), (u) => 0.042 * Math.min(1, (1 - u) * 5 + 0.12), { color: '#12a08c', gloss: 0.6 }, { n: 12, up: [0, 0, 1], over: [...o.over, 'paste'] }); tube(m, line(-0.01, 0.115), (u) => 0.036 * Math.min(1, (1 - u) * 5 + 0.12), { color: '#c8203a', gloss: 0.6 }, { n: 12, up: [0, 0, 1], over: [...o.over, 'paste'] }); });
  });
  return m;
}

export const views = {
  topics: ['toothbrush', 'toothbrushes', 'brushing teeth', 'brush your teeth'],
  whole: { says: 'A toothbrush keeps your teeth clean.' },
  parts: {
    says: 'Put paste on the bristles. Hold the handle and brush.',
    shows: [
      { name: 'Toothpaste', hue: 'pink', of: ['paste'], tells: 'It foams and cleans your teeth.', at: [-1.85, 0.7, 0.42] },
      { name: 'Bristles', hue: 'cyan', of: ['bristles'], tells: 'They scrub the food away.', at: [-1.57, 0.42, 0.44] },
      { name: 'Head', hue: 'purple', of: ['head'], tells: 'It is small to reach the back teeth.', at: [-1.81, 0.09, 0.43] },
      { name: 'Handle', hue: 'blue', of: ['handle'], tells: 'It is long to reach every tooth.', at: [0.68, 0.14, -0.28] },
    ],
  },
};
