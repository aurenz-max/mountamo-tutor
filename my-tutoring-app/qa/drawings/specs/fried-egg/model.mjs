/** A fried egg in a red frying pan. Decimetres. */
import { build as pan, view as panView } from '../pan/model.mjs';
import { linear, mix, turned } from '../../kit/shapes.mjs';

export const view = { ...panView, from: [-1.0, 6.4, 6.6] };
const white = linear('#e9e7e0'), edge = linear('#c9a874'), yolk = linear('#f0a000'), deep = linear('#e07f00');
/** The white runs out unevenly and browns at its rim. */
const wavy = (a) => 1 + 0.07 * Math.sin(3 * a + 0.6) + 0.05 * Math.sin(5 * a + 2) + 0.03 * Math.sin(8 * a);

export function build() {
  const m = pan();
  // The outside wall must not show through the opening: leave out the tiles that only the inside of the wall hides.
  const eye = view.from, through = ([x, y, z]) => { const t = (0.49 - y) / (eye[1] - y); return y < 0.49 - 0.03 && Math.hypot(x + t * (eye[0] - x), z + t * (eye[2] - z)) < 1.36; };
  for (const f of m.solids[1].faces) f.quads = f.quads.filter(q => !q.p.some(through));
  const K = 1.1, big = (line) => line.map(([r, y]) => [r * K, y]);
  m.part('egg white', () => turned(m, big([[0.86, 0.07], [0.88, 0.09], [0.84, 0.125], [0.7, 0.135], [0.5, 0.15], [0.3, 0.17], [0, 0.18]]), { k: wavy, over: 'inside', tag: 'white', mat: { color: '#e9e7e0', gloss: 0.5, skin: (p) => mix(white, edge, Math.max(0, Math.hypot(p[0], p[2]) / K / wavy(Math.atan2(p[2], p[0])) - 0.79) * 9) } }));
  m.part('yolk', () => turned(m, big([[0.34, 0.16], [0.35, 0.21], [0.31, 0.29], [0.23, 0.35], [0.12, 0.38], [0, 0.39]]), { over: ['white', 'inside'], mat: { color: '#f0a000', gloss: 0.85, skin: (p) => mix(deep, yolk, (p[1] - 0.15) * 6) } }));
  return m;
}
