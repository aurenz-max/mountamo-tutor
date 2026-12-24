/** A red tulip. Decimetres times one and a half. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 3.0, 9.5], to: [0, 1.55, 0], fov: 23, size: 900 };
const red = linear('#c4121f'), gold = linear('#e39a1c'), inner = { p0: linear('#8a0712'), p1: linear('#8f0914'), p2: linear('#8f0914'), p3: linear('#cf1c28') }, green = { color: '#3c8427', gloss: 0.3 };

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, sway = 3.2 * Math.sin(w), S = 2.05;
  const petal = (deg, r, lean, o) => m.move(turnY(deg), () => mesh(m, Array.from({ length: 15 }, (_, i) => { const u = i / 14, h = 1.12 * u, out = r * Math.sin(Math.PI * (0.08 + 0.62 * u)) + lean * u ** 3, half = (0.62 * Math.sin(Math.PI * Math.min(1, 0.1 + 0.82 * u)) ** 0.75) * (u > 0.75 ? 1 - ((u - 0.75) / 0.25) ** 2 * 0.94 : 1);
    return Array.from({ length: 11 }, (_, j) => { const a = (j / 5 - 1) * half / Math.max(0.3, r) * 1.0; return [out * Math.sin(a) * 1.02, h - 0.02 * Math.cos(a * 3), out * Math.cos(a)]; }); }), { mat: { color: '#c4121f', gloss: 0.4, skin: ([, y]) => mix(gold, inner[o.tag] ?? red, 0.45 + (y - S) * 5) }, ring: false, ...o }));
  m.move(at(0, 0, 0, sway), () => {
    m.part('leaves', () => m.move(turnY(-30), () => blade(-1, 1.75, 'low')));
    m.part('stem', () => tube(m, smooth([[0, 0, 0], [0.03, 1, 0.03], [0, S + 0.04, 0]], 14), 0.075, green, { n: 14, over: 'low', tag: 'stem' }));
    m.part('leaves', () => m.move(turnY(24), () => blade(1, 1.45, 'high')));
    m.part('petals', () => m.move(at(0, S, 0, 0), () => {
      petal(180, 0.5, 0.02, { tag: 'p0', over: 'stem' }); petal(100, 0.5, 0.02, { tag: 'p1', over: ['stem', 'p0'] }); petal(-100, 0.5, 0.02, { tag: 'p2', over: ['stem', 'p0'] });
      petal(0, 0.5, 0.0, { tag: 'p3', over: ['stem', 'p0', 'p1', 'p2'] }); petal(58, 0.55, 0.06, { tag: 'p4', over: ['stem', 'p0', 'p1', 'p2', 'p3'] }); petal(-58, 0.55, 0.06, { tag: 'p5', over: ['stem', 'p0', 'p1', 'p2', 'p3'] });
    }));
  });
  function blade(s, l, tag) { mesh(m, Array.from({ length: 21 }, (_, i) => { const u = i / 20, b = 0.24 * Math.sin(Math.PI * Math.min(1, 0.12 + 0.88 * u)) ** 0.7, x = s * (0.05 + 0.75 * u ** 1.5), y = l * Math.sin(u * 1.75) * 0.98; return [-1, -0.5, 0, 0.5, 1].map(v => [x + v * b * 0.45, y - v * s * b * 0.35 + 0.05 * v * v, 0.1 + v * b * 0.8 + 0.2 * u]); }), { mat: green, ring: false, tag, over: tag === 'high' ? ['stem', 'low'] : undefined }); }
  return m;
}
export const motion = { seconds: 3.6, frames: 18, build, slip: 4 };
export { views } from './views.mjs';
