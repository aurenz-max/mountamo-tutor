/** A chocolate chip cookie, tipped up to show its top. Decimetres times three. */
import { Model } from '../../kit/solids.mjs';
import { linear, mesh, mix, oval, smooth } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-0.9, 6.2, 5.2], to: [0, 0.2, 0], fov: 22, size: 1000 };
const dough = linear('#c07f38'), edge = linear('#8f531c'), chip = { color: '#2c1509', gloss: 0.6 };

export function build() {
  const m = new Model(), rnd = dice(23), bump = (a, r) => 0.02 * Math.sin(5 * a + 7 * r) * Math.sin(11 * r) + 0.012 * Math.sin(8 * a - 13 * r), top = (r) => 0.3 - 0.12 * r ** 4;
  const key = smooth([[0.001, 0], [0.95, 0], [1.18, 0.05], [1.25, 0.12], [1.17, 0.22], [1.0, 0.28]], 22), N = 84;
  m.part('cookie', () => {
    const wob = (a) => 1 + 0.006 * Math.sin(5 * a) + 0.004 * Math.sin(8 * a + 1), rings = [...key.map(([r, y]) => [r, y, 0]), ...Array.from({ length: 22 }, (_, i) => { const r = 0.97 * (1 - i / 21); return [Math.max(0.001, r), top(r), 1]; })];
    mesh(m, rings.map(([r, y, up]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = r * wob(a); return [q * Math.cos(a), y + (up ? bump(a, r) * Math.min(1, r * 4) : 0), q * Math.sin(a)]; })), { mat: { color: '#c07f38', gloss: 0.12, skin: ([x, , z]) => { const r = Math.hypot(x, z); return mix(dough, edge, (r - 0.75) * 1.7 + 0.12 * Math.sin(x * 21) * Math.sin(z * 19)); } }, tag: 'cookie' });
  });
  m.part('chips', () => { for (let i = 0; i < 17; i++) { const a = i * 2.39996 + 0.3 * rnd(), r = 1.0 * Math.sqrt((i + 0.35) / 17), s = 0.105 + 0.04 * rnd(), x = r * Math.cos(a), z = r * Math.sin(a); oval(m, [x, top(r) + bump(a, r) + 0.02, z], [s * 1.15, s * 0.62, s], chip, { n: 26, rows: 14, over: 'cookie', shape: ([px, py, pz]) => [px + 0.012 * Math.sin(py * 60 + i), py, pz + 0.012 * Math.sin(px * 50)] }); } });
  return m;
}

export const views = {
  topics: ['chocolate chip cookie', 'chocolate chip cookies', 'bake cookies', 'baking cookies'],
  whole: { says: 'A cookie is baked in the oven.' },
  parts: {
    says: 'The dough gets crisp in the oven. The chips go soft and then hard again.',
    shows: [
      { name: 'Chocolate chips', hue: 'purple', of: ['chips'], tells: 'They melt a little when hot.', at: [-0.14, -0.01, 0.32] },
      { name: 'Dough', hue: 'amber', of: ['cookie'], tells: 'It spreads out flat and turns brown.', at: [-0.32, -0.33, 0.55] },
    ],
  },
};
