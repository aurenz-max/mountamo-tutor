/** A doughnut with pink icing. Decimetres times two. */
import { dice } from '../../kit/parts.mjs';
import { Model, add, cross, sub } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, seen } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 6.2, 5.9], to: [0, 0.3, 0.02], fov: 22, size: 900 };
const dough = linear('#b0702a'), pale = linear('#d3a45e'), bits = ['#1f7fd0', '#e8b010', '#2f9a4a', '#f2f4f8', '#7a3cb0'].map(c => paint(c, 0.5));

export function build() {
  const m = new Model(), A = 0.88, B = 0.46, N = 84, K = 34;
  const ring = (a, v, k = 1) => { const r = A + B * k * Math.cos(v); return [r * Math.cos(a), 0.42 + B * 0.88 * k * Math.sin(v), r * Math.sin(a)]; };
  const hoop = (f, o) => mesh(m, Array.from({ length: N }, (_, i) => Array.from({ length: K }, (_, j) => f((i / N) * 2 * Math.PI, j / K))), { loop: true, ...o });
  m.part('dough', () => hoop((a, v) => ring(a, v * 2 * Math.PI, 1 + 0.01 * Math.sin(5 * a)), { mat: { color: '#b0702a', gloss: 0.15, skin: ([, y]) => mix(dough, pale, 1 - Math.abs(y - 0.38) * 5) }, tag: 'dough' }));
  // The icing covers the top and stops in a wavy line.
  m.part('icing', () => mesh(m, Array.from({ length: N + 1 }, (_, i) => { const a = (i / N) * 2 * Math.PI, lo = 0.34 - 0.17 * Math.sin(7 * a) - 0.08 * Math.sin(11 * a + 1), hi = Math.PI - 0.25 + 0.1 * Math.sin(6 * a); return Array.from({ length: 25 }, (_, j) => { const u = j / 24, e = Math.min(1, Math.min(u, 1 - u) * 9); return ring(a, lo + (hi - lo) * u, 1.0 + 0.085 * Math.sqrt(e)); }); }), { mat: { color: '#cf5f8c', gloss: 0.6 }, ring: false, over: 'dough', tag: 'icing' }));
  m.part('sprinkles', () => { const rnd = dice(19), put = []; for (let i = 0; i < 900 && put.length < 90; i++) { const a = rnd() * 2 * Math.PI, v = 0.4 + rnd() * 2.1, b = rnd() * 6, p = ring(a, v, 1.1), n = [Math.cos(v) * Math.cos(a), Math.sin(v), Math.cos(v) * Math.sin(a)]; if (!seen(m, view, p, n) || put.some(q => Math.hypot(...sub(q, p)) < 0.13)) continue; put.push(p); const t = [-Math.sin(a), 0, Math.cos(a)], s = cross(n, t), d = add(t.map(q => q * Math.cos(b)), s, Math.sin(b)); m.hose({ pts: [add(p, d, -0.045), add(p, d, 0.045)], r: 0.019, mat: bits[put.length % 5], over: ['icing', 'dough'], noShadow: true }); } });
  return m;
}

export const views = {
  topics: ['donut', 'donuts', 'doughnut', 'doughnuts'],
  whole: { says: 'A donut has a hole in the middle.' },
  parts: {
    says: 'The dough is fried and then dipped in icing. The hole helps the middle cook.',
    shows: [
      { name: 'Sprinkles', hue: 'cyan', of: ['sprinkles'], tells: 'They are tiny bits of sugar.', at: [0.1, 0.08, 0.86] },
      { name: 'Icing', hue: 'pink', of: ['icing'], tells: 'It is sweet and sets on top.', at: [-0.6, 0.19, 0.47] },
      { name: 'Dough', hue: 'amber', of: ['dough'], tells: 'It is soft, like sweet bread.', at: [0.28, -0.26, 0.73] },
    ],
  },
};
