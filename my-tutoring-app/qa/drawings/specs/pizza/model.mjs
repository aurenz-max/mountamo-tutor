/** A slice of pizza. Decimetres divided by two. */
import { Model, at, circle, rad, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-0.8, 5.0, 6.4], to: [0, 0.12, 0.02], fov: 24, size: 900 };
const crust = { color: '#a8641e', gloss: 0.15, skin: ([x, y, z]) => mix(linear('#8a4a14'), linear('#cf9546'), 0.55 + 0.35 * Math.sin(x * 9 + z * 4) * Math.sin(x * 5 + 1) + (y - 0.15) * -0.8) }, base = paint('#c48b42', 0.1), sauce = paint('#a81c0e', 0.4), cheese = { color: '#dfa52a', gloss: 0.45, skin: ([x, , z]) => mix(linear('#e6b43c'), linear('#d08220'), 0.3 + 0.4 * Math.sin(x * 11 + 2) * Math.sin(z * 9)) }, meat = paint('#a8261a', 0.35), leaf = paint('#2f7a1c', 0.3);

export function build() {
  const m = new Model(), L = 2.7, A = rad(24), tip = [0, 1.4];
  // The slice points at the child. (r, a) runs from the tip out to the crust.
  const P = (r, a) => [tip[0] + r * Math.sin(a), tip[1] - r * Math.cos(a)], wedge = (r0, r1, k, wob = 0) => { const p = [P(r0, 0)]; for (let i = 0; i <= 26; i++) { const u = i / 26, r = r0 + (r1 - r0) * u; p.push(P(r, A * k + (wob * Math.sin(u * 23)) / Math.max(0.5, r))); } for (let i = 1; i < 14; i++) p.push(P(r1, A * k * (1 - (2 * i) / 14))); for (let i = 26; i >= 0; i--) { const u = i / 26, r = r0 + (r1 - r0) * u; p.push(P(r, -A * k - (wob * Math.sin(u * 19 + 1)) / Math.max(0.5, r))); } return p.map(([x, z]) => [x, -z]); };
  m.move(turnY(-12), () => {
    m.part('base', () => m.ext({ pts: wedge(0, L, 1), axis: 'y', from: 0, to: 0.12, bevel: 0.03, mat: base, tag: 'base' }));
    m.part('sauce', () => m.ext({ pts: wedge(0.12, L - 0.02, 0.97, 0.02), axis: 'y', from: 0.11, to: 0.15, mat: sauce, over: 'base', tag: 'sauce' }));
    m.part('cheese', () => { m.ext({ pts: wedge(0.26, L - 0.12, 0.9, 0.05), axis: 'y', from: 0.14, to: 0.2, bevel: 0.012, mat: cheese, over: ['base', 'sauce'], tag: 'cheese' }); });
    m.part('crust', () => tube(m, Array.from({ length: 41 }, (_, i) => { const [x, z] = P(L + 0.08, A * 1.03 * ((i / 40) * 2 - 1)); return [x, 0.17, z]; }), (u) => 0.21 + 0.018 * Math.sin(u * 31) + 0.012 * Math.sin(u * 53), crust, { n: 30, up: [0, 1, 0], over: ['base', 'sauce', 'cheese'], tag: 'crust' }));
    const o = { over: ['cheese', 'sauce', 'base'] };
    m.part('pepperoni', () => { for (const [r, a] of [[0.92, 0.02], [1.6, -0.2], [1.75, 0.2], [2.25, -0.03]]) { const [x, z] = P(r, a); m.move(at(x, 0.19, z), () => { turned(m, [[0.25, 0], [0.26, 0.025], [0.25, 0.05], [0.21, 0.045], [0.001, 0.04]], { n: 40, mat: meat, ...o, tag: 'meat' }); for (let i = 0; i < 6; i++) { const q = i * 2.4 + r, e = 0.17 * Math.sqrt((i + 0.5) / 6); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(0.022, 12).map(([u, v]) => m.point([e * Math.cos(q) + u, 0.052, e * Math.sin(q) + v])).reverse() }], mat: paint('#d8705a', 0.3), over: [...o.over, 'meat'], noShadow: true }); } }); } });
    m.part('basil', () => { for (const [r, a, t] of [[1.28, 0.24, 40], [2.12, 0.27, -30], [2.2, -0.29, 110], [1.24, -0.18, -60]]) { const [x, z] = P(r, a); m.move(at(x, 0.21, z).multiply(turnY(t)), () => mesh(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12, w = 0.09 * Math.sin(Math.PI * u ** 0.8) + 0.002; return [-1, 0, 1].map(v => [-0.17 + 0.34 * u, 0.02 + 0.03 * Math.sin(Math.PI * u) + 0.03 * Math.abs(v), v * w]); }), { mat: leaf, ring: false, over: [...o.over, 'meat'] })); } });
  });
  return m;
}

export const views = {
  topics: ['slice of pizza', 'pizza slice', 'make a pizza', 'make pizza', 'making pizza', 'pizza toppings', 'pizza is made'],
  whole: { says: 'A slice of pizza is one piece of a whole pizza.' },
  parts: {
    says: 'Dough goes first. Then sauce, then cheese, then the toppings.',
    shows: [
      { name: 'Crust', hue: 'amber', of: ['crust', 'base'], tells: 'It is baked bread dough.', at: [-0.8, 0.4, -0.99] },
      { name: 'Sauce', hue: 'pink', of: ['sauce'], tells: 'It is made from tomatoes.', at: [-0.15, -0.6, 0.42] },
      { name: 'Cheese', hue: 'orange', of: ['cheese'], tells: 'It melts in the hot oven.', at: [-0.17, -0.39, 0.27] },
      { name: 'Pepperoni', hue: 'purple', of: ['pepperoni'], tells: 'It is thin round slices of meat.', at: [0.01, -0.12, 0.07] },
      { name: 'Basil', hue: 'cyan', of: ['basil'], tells: 'It is a leaf that tastes good.', at: [-0.47, 0.48, -0.48] },
    ],
  },
};
