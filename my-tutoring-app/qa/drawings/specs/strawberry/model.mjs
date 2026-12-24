/** A ripe strawberry with its leaves, lying on its side. Centimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, seen, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 3.2, 7.6], to: [0, 0.85, 0], fov: 23, size: 1000 };
const red = linear('#b80d14'), pale = linear('#c9432c'), leaf = { color: '#3f7a1f', gloss: 0.2 };
const line = smooth([[0.001, -1.25], [0.2, -1.2], [0.5, -0.88], [0.8, -0.35], [0.94, 0.15], [0.86, 0.55], [0.55, 0.76], [0.001, 0.72]], 48);

export function build() {
  const m = new Model();
  m.move(at(0.05, 0.93, 0, 38).multiply(turnX(-18)), () => {
    m.part('berry', () => turned(m, line, { k: (a) => 1 + 0.02 * Math.sin(3 * a), mat: { color: '#b80d14', gloss: 0.7, skin: (p) => mix(red, pale, (p[0] * -0.5 + p[1] - 1.5) * 1.6) }, tag: 'berry' }));
    m.part('seeds', () => {
      for (let row = 0; row < 11; row++) {
        const y = -1.1 + row * 0.155, i = line.findIndex(q => q[1] >= y && q[0] > 0.1), [r0, y0] = line[Math.max(0, i - 1)], [r1, y1] = line[i], r = r0 + ((r1 - r0) * (y - y0)) / (y1 - y0), count = Math.max(4, Math.round(r * 17)), sl = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / sl, ny = -(r1 - r0) / sl;
        for (let j = 0; j < count; j++) { const a = ((j + (row % 2) / 2) / count) * 2 * Math.PI, on = (s, o) => [(r + s * -ny + o * nr) * Math.cos(a), y + s * nr + o * ny, (r + s * -ny + o * nr) * Math.sin(a)], n = [nr * Math.cos(a), ny, nr * Math.sin(a)];
          if (!seen(m, view, on(0, 0), n)) continue;
          m.hose({ pts: [on(-0.022, 0.004), on(0.022, 0.004)], r: 0.02, mat: paint('#dcae4a', 0.4), over: 'berry', noShadow: true }); }
      }
    });
    m.part('leaves', () => {
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * 2 * Math.PI, len = 0.86 + 0.12 * (i % 2);
        mesh(m, Array.from({ length: 13 }, (_, p) => { const u = p / 12, w = 0.21 * Math.sin(Math.PI * Math.min(1, u * 0.93 + 0.07)) ** 0.8, r = u * len, y = 0.8 + 0.12 * Math.sin(u * 2.6) - 0.34 * u * u + (i % 2) * 0.05; return [-1, -0.5, 0, 0.5, 1].map(v => [r * Math.cos(a) - v * w * Math.sin(a), y - 0.05 * (1 - v * v), r * Math.sin(a) + v * w * Math.cos(a)]); }), { mat: leaf, ring: false, over: 'berry', tag: 'leaf' });
      }
    });
    m.part('stalk', () => tube(m, smooth([[0, 0.78, 0], [0.02, 1.0, 0], [0.12, 1.25, 0.04]], 8), 0.05, leaf, { over: ['leaf', 'berry'] }));
  });
  return m;
}
export { views } from './views.mjs';
