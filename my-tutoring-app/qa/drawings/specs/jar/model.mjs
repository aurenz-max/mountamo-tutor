/** An empty glass jar with a lid. Decimetres divided by 1.5. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mix, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 2.6, 8.2], to: [0, 1.08, 0], fov: 21, size: 800 };
const tin = paint('#a9b3bf', 0.8), edge = { color: '#cfe8f4', gloss: 1 }, white = { color: '#ffffff', glow: 0.9, gloss: 0 };

export function build() {
  const m = new Model(), line = smooth([[0.6, 0], [0.74, 0.05], [0.8, 0.18], [0.8, 1.35], [0.74, 1.58], [0.62, 1.7], [0.6, 1.8]], 40), wall = (y) => line.reduce((b, q) => (Math.abs(q[1] - y) < Math.abs(b[1] - y) ? q : b))[0];
  // The back of the glass is a little darker than the front; both are painted, so it looks clear on a dark or a light page.
  m.part('back', () => { turned(m, line.map(([r, y]) => [r * 0.985, y]), { n: 64, flip: true, both: true, mat: { color: '#5f9cbc', gloss: 0.5, skin: ([x, y]) => mix(linear('#5b97b8'), linear('#a5d0e4'), 0.35 + 0.3 * x + 0.12 * y) }, tag: 'back' }); });
  m.part('floor', () => { turned(m, [[0.68, 0.12], [0.45, 0.16], [0.001, 0.18]], { n: 60, mat: { color: '#8cc3dc', gloss: 0.9 }, over: 'back', tag: 'floor' }); });
  const o = { over: ['back', 'floor'], noShadow: true }, on = (a, y) => [wall(y) * 1.003 * Math.sin(a), y, wall(y) * 1.003 * Math.cos(a)];
  m.part('front', () => { tube(m, circle(0.7, 60).map(([x, z]) => [x, 0.05, z]), 0.05, edge, { n: 12, loop: true, up: [0, 1, 0], ...o, tag: 'foot' }); for (const s of [-1, 1]) m.hose({ pts: line.map(([r, y]) => [s * r * 0.99, y, 0.12 * s]), r: 0.022, mat: edge, ...o, tag: 'side' });
    const shine = (p) => decal(m, p, [p.reduce((q, v) => q + v[0], 0) / p.length, p.reduce((q, v) => q + v[1], 0) / p.length], on, white, { ...o, tag: 'shine' }); shine([[-0.95, 0.35], [-0.76, 0.32], [-0.72, 0.8], [-0.72, 1.4], [-0.95, 1.36], [-0.98, 0.8]]); shine([[-0.6, 0.5], [-0.54, 0.5], [-0.52, 1.0], [-0.54, 1.4], [-0.6, 1.4]]); shine([[0.98, 0.3], [1.06, 0.36], [1.06, 0.8], [0.98, 0.76]]); });
  m.part('lid', () => { turned(m, [[0.62, 1.74], [0.7, 1.76], [0.7, 2.04], [0.66, 2.09], [0.58, 2.09], [0.55, 2.07], [0.001, 2.075]], { n: 96, k: (a, y) => 1 + (y > 1.75 && y < 2.05 ? 0.014 * Math.sin(a * 32) : 0), mat: tin, over: [...o.over, 'side', 'shine', 'foot'], tag: 'lid' }); });
  return m;
}
