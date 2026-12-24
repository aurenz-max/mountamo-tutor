/** A slice of watermelon. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 2.6, 8], to: [0, 0.72, 0], fov: 22, size: 900 };
const flesh = paint('#c4182a', 0.3), pale = paint('#dfe3c4', 0.2), rind = { color: '#2a6e22', gloss: 0.4 }, seed = paint('#17120f', 0.6);

export function build() {
  const m = new Model(), R = 1.45, T = 0.34, half = (r, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI + (i / n) * Math.PI; return [r * Math.cos(a), R + r * Math.sin(a)]; });
  const dark = linear('#15471a'), light = linear('#4f9a35');
  m.move(turnX(-6), () => {
    m.part('rind', () => { const line = half(R, 60); mesh(m, line.map(([x, y]) => Array.from({ length: 9 }, (_, j) => [x, y, -T + (j / 8) * 2 * T])), { mat: { ...rind, skin: ([x, y, z]) => mix(light, dark, 0.5 + 0.9 * Math.sin(Math.atan2(y - R, x) * 22 + Math.sin(z * 9)) ) }, ring: false, tag: 'rind' }); });
    m.part('slice', () => { m.ext({ pts: half(R - 0.015), from: -T, to: T, mat: rind, over: 'rind', tag: 'slice' });
      const on = (p, mat, o = 1) => m.paint({ p: p.map(q => [...q, T]), n: [0, 0, 1], mat, opacity: o });
      on(half(R - 0.07), pale); on(half(R - 0.17), paint('#d98a86', 0.2)); on(half(R - 0.21), flesh);
      const top = (r, mat) => m.paint({ p: [[-r, R, T], [r, R, T], [r, R, -T], [-r, R, -T]], n: [0, 1, 0], mat }); top(R - 0.07, pale); top(R - 0.18, flesh);
    });
    m.part('seeds', () => { for (const [r, n, o] of [[1.02, 9, 0], [0.7, 6, 0.5], [0.36, 3, 0]]) for (let i = 0; i < n; i++) { const a = Math.PI + ((i + 0.5) / n) * Math.PI, c = [r * Math.cos(a), R + r * Math.sin(a)]; m.move(at(c[0], c[1], T, (a * 180) / Math.PI + 90), () => oval(m, [0, 0, 0.005], [0.042, 0.075, 0.03], seed, { n: 16, rows: 10, over: 'slice', noShadow: true })); } });
  });
  return m;
}
export { views } from './views.mjs';
