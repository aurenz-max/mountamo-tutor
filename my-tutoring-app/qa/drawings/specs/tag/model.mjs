/** A yellow tag on a string. Centimetres divided by two. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 1.3, 8.8], to: [0.15, 0.1, 0], fov: 23, size: 850 }, ground = false;
const card = paint('#dfa81a', 0.2), ring = paint('#a9b4c0', 0.8), string = paint('#d6cfbc', 0.05), line = paint('#8a5f08', 0.1);

export function build() {
  const m = new Model(), W = 1.35, H = 0.72, hx = -0.98;
  m.move(at(0.2, -0.25, 0, -16), () => {
    m.part('string', () => tube(m, smooth([[hx, 0, -0.02], [hx - 0.35, 0.32, -0.12], [hx - 0.3, 0.95, -0.1], [hx + 0.2, 1.3, 0]], 22), 0.032, string, { n: 10, tag: 'behind' }));
    m.part('card', () => m.ext({ pts: [[-0.85, -H], [W, -H], [W, H], [-0.85, H], [-W, 0.3], [-W, -0.3]], holes: [circle(0.11, 24, hx, 0).reverse()], from: -0.04, to: 0.04, bevel: 0.02, mat: card, over: 'behind', tag: 'card' }));
    m.part('ring', () => tube(m, circle(0.15, 32).map(([x, y]) => [hx + x, y, 0.045]), 0.045, ring, { n: 12, loop: true, over: ['card', 'behind'], tag: 'ring' }));
    m.part('mark', () => { const star = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.17 : 0.42; return [0.32 + r * Math.cos(a), 0.06 + r * Math.sin(a)]; }); m.ext({ pts: star, from: 0.04, to: 0.07, bevel: 0.015, mat: paint('#c4202a', 0.3), over: ['card', 'behind'] }); m.hose({ pts: [[-0.75, -0.56, 0.042], [W - 0.14, -0.56, 0.042]], r: 0.012, mat: line, over: 'card', noShadow: true }); m.hose({ pts: [[-0.75, 0.56, 0.042], [W - 0.14, 0.56, 0.042]], r: 0.012, mat: line, over: 'card', noShadow: true }); });
    m.part('string', () => tube(m, smooth([[hx, 0, 0.02], [hx - 0.12, 0.28, 0.14], [hx + 0.02, 0.85, 0.1], [hx + 0.2, 1.3, 0], [hx + 0.3, 1.5, 0]], 26), 0.032, string, { n: 10, over: ['card', 'ring', 'behind'], tag: 'infront' }));
    m.part('knot', () => { oval(m, [hx + 0.2, 1.3, 0.02], [0.08, 0.075, 0.075], string, { n: 16, rows: 10, over: ['infront', 'behind'] }); tube(m, smooth([[hx + 0.2, 1.3, 0], [hx + 0.42, 1.36, 0.04], [hx + 0.55, 1.2, 0.05]], 10), 0.03, string, { n: 10, over: ['infront', 'behind'] }); });
  });
  return m;
}
