/** A bowl of rice. Decimetres times two. */
import { Model, add, circle, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { seen, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.2, 3.4, 7.8], to: [0, 0.68, 0], fov: 22, size: 850 };
const red = { color: '#a81420', gloss: 0.7 }, grain = ['#dedcd2', '#ebe9e0', '#cfcdc2'].map(c => paint(c, 0.25)), wood = paint('#6b3216', 0.4);

export function build() {
  const m = new Model(), out = smooth([[0.001, 0], [0.42, 0], [0.45, 0.12], [0.62, 0.2], [0.98, 0.5], [1.14, 0.88]], 36);
  m.part('bowl', () => { turned(m, out, { n: 72, mat: red, over: ['heap', 'grain0', 'grain1', 'grain2'], tag: 'bowl' }); });
  const top = (r) => 0.82 + 0.5 * Math.sqrt(Math.max(0, 1 - (r / 1.09) ** 2));
  m.part('rice', () => { turned(m, Array.from({ length: 22 }, (_, i) => { const r = 1.09 * (1 - i / 21); return [r + 1e-3, top(r)]; }), { n: 60, mat: { color: '#d8d5c9', gloss: 0.05 }, tag: 'heap' });
    // Hundreds of grains lie every way on the heap.
    const rnd = dice(3), f = [[], [], []]; for (let i = 0; i < 1050; i++) { const r = 1.07 * Math.sqrt((i + 0.5) / 1050), a = i * 2.39996, x = r * Math.cos(a), z = r * Math.sin(a), n = unit([x * 0.42 / 1.19 / Math.sqrt(Math.max(0.05, 1 - (r / 1.09) ** 2)), 1, z * 0.42 / 1.19 / Math.sqrt(Math.max(0.05, 1 - (r / 1.09) ** 2))]), p = [x, top(r) + 0.012, z]; if (!seen(m, view, p, n)) continue; const q = rnd() * Math.PI, u = unit(cross(n, [Math.cos(q), 0.1, Math.sin(q)])), v = cross(n, u), L = 0.062 + 0.012 * rnd(), w = 0.021, tilt = unit(add(n, [rnd() - 0.5, 0, rnd() - 0.5], 0.9)); f[i % 3].push({ kind: 'cap', holes: [], n: m.dir(tilt), p: circle(1, 9).map(([c, s]) => m.point(add(add(p, u, L * c), v, w * s))) }); } f.forEach((faces, k) => m.keep({ faces, mat: grain[k], over: ['heap', ...(k ? ['grain0'] : []), ...(k > 1 ? ['grain1'] : [])], tag: `grain${k}`, noShadow: true })); });
  m.part('rim', () => tube(m, circle(1.13, 72).map(([x, z]) => [x, 0.88, z]), 0.032, paint('#c22230', 0.7), { n: 10, loop: true, up: [0, 1, 0], over: ['bowl'], tag: 'rim' }));
  m.solids.find(s => s.tag === 'rim').over = []; m.solids.find(s => s.tag === 'heap').over = 'rim';
  m.part('rim', () => tube(m, Array.from({ length: 40 }, (_, i) => { const a = (i / 39) * Math.PI; return [1.13 * Math.cos(a), 0.88, 1.13 * Math.sin(a)]; }), 0.032, paint('#c22230', 0.7), { n: 10, up: [0, 1, 0], over: ['bowl', 'heap', 'grain0', 'grain1', 'grain2', 'rim'] }));
  m.part('chopsticks', () => { for (const z of [1.42, 1.62]) m.hose({ pts: [[-1.35, 0.05, z + 0.12], [1.5, 0.05, z - 0.1]], r: 0.04, mat: wood, over: ['bowl'] }); });
  return m;
}
