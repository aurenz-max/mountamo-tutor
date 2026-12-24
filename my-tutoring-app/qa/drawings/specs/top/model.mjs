/** A spinning top. Centimetres divided by two. */
import { Model, at, dot, rad, sub, turnY, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 3.0, 8], to: [0, 1.12, 0], fov: 22, size: 620 };
const wood = paint('#c08a48', 0.45), shiny = (c) => paint(c, 0.75);

export function build(t = 0) {
  const m = new Model(), spin = 120 * t, lean = 7;
  // It leans, and the lean goes round once in each loop.
  m.move(at(0, 0.02, 0).multiply(turnY(-360 * t)).multiply(at(0, 0, 0, lean)).multiply(turnY(360 * t)), () => {
    m.part('point', () => m.lathe({ line: [[0.001, 0], [0.06, 0.08], [0.09, 0.3]], n: 24, mat: paint('#aab4c0', 0.8), tag: 'point' }));
    const line = smooth([[0.08, 0.26], [0.3, 0.42], [0.86, 0.86], [1.1, 1.16], [1.08, 1.36], [0.8, 1.52], [0.36, 1.62], [0.14, 1.7]], 49), R = (y) => line.reduce((b, q) => (Math.abs(q[1] - y) < Math.abs(b[1] - y) ? q : b))[0], prev = ['point'];
    m.part('top', () => { [[0, 10, '#c4141e'], [10, 19, '#e0a40c'], [19, 29, '#1f74c8'], [29, 38, '#c4141e'], [38, 48, '#e0a40c']].forEach(([a, b, c], i) => { turned(m, line.slice(a, b + 1), { n: 56, mat: shiny(c), over: prev.slice(), tag: `r${i}` }); prev.push(`r${i}`); }); });
    // Stars on the blue band show that it is turning.
    m.part('stars', () => { for (let k = 0; k < 6; k++) { const a = rad(k * 60 + spin), y = 1.17, at2 = (u, v) => { const r = R(y + v) + 0.012; return [r * Math.cos(a + u / 1.1), y + v, r * Math.sin(a + u / 1.1)]; }, n = [Math.cos(a), 0, Math.sin(a)]; const big = Math.max(1e-3, Math.min(1, (dot(m.dir(n), unit(sub(view.from, m.point(at2(0, 0))))) - 0.12) * 4)); // a star shrinks away as it goes round the side, so none is ever seen edge-on
       m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(n), p: Array.from({ length: 10 }, (_, i) => { const q = (i / 10) * 2 * Math.PI + Math.PI / 2, r = (i % 2 ? 0.055 : 0.13) * big; return m.point(at2(-r * Math.cos(q), r * Math.sin(q))); }) }], mat: paint('#f2f4f8', 0.3), over: prev, noShadow: true }); } });
    m.part('stem', () => turned(m, smooth([[0.13, 1.66], [0.1, 1.76], [0.09, 2.1], [0.15, 2.22], [0.13, 2.32], [0.001, 2.35]], 22), { n: 30, mat: wood, over: prev }));
  });
  return m;
}
export const motion = { seconds: 1.5, frames: 15, build };

export const views = {
  topics: ['spinning top', 'spinning tops', 'toy top'],
  whole: { says: 'A top stands up only while it spins.' },
  parts: {
    says: 'Twist the handle and let go. It spins on its point.',
    shows: [
      { name: 'Handle', hue: 'orange', of: ['stem'], tells: 'It is for twisting.', at: [-0.26, 2.21, -0.03] },
      { name: 'Body', hue: 'blue', of: ['top', 'stars'], tells: 'It is wide, so it spins for long.', at: [-0.14, 0.98, 0.04] },
      { name: 'Point', hue: 'pink', of: ['point'], tells: 'It is the only part on the floor.', at: [-0.02, 0.14, 0] },
    ],
  },
};
