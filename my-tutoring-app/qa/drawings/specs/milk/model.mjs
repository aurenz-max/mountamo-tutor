/** A glass of milk. Centimetres times four. */
import { Model, circle } from '../../kit/solids.mjs';
import { decal, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 3.0, 8], to: [0, 1.08, 0], fov: 22, size: 900 };
const milk = { color: '#dfe3e8', gloss: 0.35 }, glass = { color: '#7fb8dc', gloss: 1 };

export function build() {
  const m = new Model(), wall = (y) => 0.6 + 0.16 * (y / 2.1), full = 1.72;
  m.part('milk', () => turned(m, [[0.001, 0.15], [0.55, 0.15], [0.585, 0.2], ...Array.from({ length: 12 }, (_, i) => { const y = 0.25 + (i / 11) * (full - 0.25); return [wall(y) - 0.04, y]; }), [0.001, full]], { n: 60, mat: milk, tag: 'milk' }));
  // The glass is only seen at its edges: a thick foot, the empty rim, and long bright streaks where the window shows.
  m.part('glass', () => {
    turned(m, smooth([[0.001, 0], [0.55, 0], [0.61, 0.04], [0.615, 0.13], [0.6, 0.17]], 12), { n: 60, mat: { ...glass, color: '#5b97c0' }, over: 'milk', tag: 'foot' });
    const o = { over: ['milk', 'foot'], noShadow: true }, ring = (y, r, w, mat, more = {}) => tube(m, circle(r, 60).map(([x, z]) => [x, y, z]), w, mat, { n: 10, loop: true, up: [0, 1, 0], ...o, ...more });
    ring(2.1, wall(2.1), 0.022, { color: '#cfe6f5', gloss: 1 }, { tag: 'rim' });
    for (const s of [-1, 1]) m.hose({ pts: Array.from({ length: 6 }, (_, i) => { const y = 0.12 + (i / 5) * 1.96; return [s * wall(y) * 0.997, y, 0.06]; }), r: 0.012, mat: { color: '#a9d3ec', gloss: 1 }, ...o });
    const on = (a, y) => [wall(y) * 1.004 * Math.sin(a), y, wall(y) * 1.004 * Math.cos(a)], shine = { color: '#ffffff', glow: 0.8, gloss: 0 };
    decal(m, [[-0.86, 0.4], [-0.72, 0.36], [-0.68, 1.1], [-0.68, 1.95], [-0.86, 1.95], [-0.88, 1.1]], [-0.77, 1.15], on, shine, o);
    decal(m, [[-0.58, 0.9], [-0.53, 0.88], [-0.5, 1.5], [-0.5, 1.95], [-0.56, 1.95]], [-0.54, 1.45], on, shine, o);
  });
  return m;
}
