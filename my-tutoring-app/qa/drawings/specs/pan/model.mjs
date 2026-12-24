/** A red enamelled frying pan with a wooden handle. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { linear, mix, smooth, tube, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 5.6, 7.4], to: [0.5, 0.2, 0.5], fov: 27, size: 1000 };
const red = paint('#a5121d', 0.75), wood = paint('#a8713a', 0.4);
const steel = { color: '#aab2bf', metal: 1, gloss: 0.6 }, base = linear('#7d838e');

export function build() {
  const m = new Model(), coat = { color: '#7d838e', metal: 0.3, gloss: 0.45, skin: (p) => mix(base, linear('#9aa0ab'), 0.3 + 0.3 * Math.sin(Math.hypot(p[0], p[2]) * 70)) };
  m.part('pan', () => vessel(m, {
    out: smooth([[0.001, 0], [1.0, 0.0], [1.12, 0.03], [1.25, 0.2], [1.38, 0.44], [1.43, 0.47], [1.41, 0.5], [1.37, 0.49]], 36),
    inn: smooth([[0.001, 0.06], [0.6, 0.06], [1.02, 0.065], [1.12, 0.1], [1.22, 0.25], [1.36, 0.485]], 34), mat: red, inside: coat, tag: 'inside', n: 72 }));
  m.part('handle', () => {
    const way = (k) => [1.1 + 1.5 * k, 0, 1.5 * k];
    const p = [[0, 0.36], [0.12, 0.42], [0.3, 0.52], [0.6, 0.63], [0.85, 0.68], [1, 0.68]].map(([k, y]) => { const q = way(k); return [q[0], y, q[2] + 0.75]; });
    tube(m, smooth(p.slice(0, 3), 8), 0.1, steel, { up: [0, 1, 0], flat: 0.35, tag: 'neck' });
    tube(m, smooth(p.slice(2), 20), (t) => 0.14 + 0.035 * Math.sin(t * Math.PI), wood, { up: [0, 1, 0], flat: 0.62, over: 'neck' });
  });
  return m;
}

export const views = {
  topics: ['frying pan', 'frying pans', 'skillet'],
  whole: { says: 'A frying pan cooks food on the stove.' },
  parts: {
    says: 'Heat comes up through the metal and cooks the food. Hold the wooden handle, because it stays cooler.',
    shows: [
      { name: 'Cooking part', hue: 'amber', of: [(s) => s.tag === 'inside'], tells: 'It gets hot and cooks the food.', at: [0.05, 0.29, -0.1] },
      { name: 'Rim', hue: 'pink', of: ['pan'], tells: 'It keeps the food from sliding out.', at: [-0.02, -0.38, 0.51] },
      { name: 'Wooden handle', hue: 'cyan', of: [(s) => s.part === 'handle' && s.tag !== 'neck'], tells: 'It stays cool enough to hold.', at: [2.4, 0.58, 1.88] },
      { name: 'Neck', hue: 'purple', of: [(s) => s.tag === 'neck'], tells: 'It joins the handle to the pan.', at: [1.45, 0.42, 1.01] },
    ],
  },
};
