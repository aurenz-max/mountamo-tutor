/** A sandwich cut corner to corner. Decimetres. */
import { Model, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval } from '../../kit/shapes.mjs';

export const view = { from: [-0.6, 3.2, 8], to: [0, 0.48, 0], fov: 22, size: 900 };
const crumb = paint('#dcc797', 0.04), crust = paint('#9a5a22', 0.2), toms = paint('#b3160f', 0.4), cheese = paint('#dc9a10', 0.35), ham = paint('#c96f72', 0.3), leaf = { color: '#5c9c2a', gloss: 0.25 };

export function build() {
  const m = new Model(), W = 1.35, D = 1.25;
  // Half a square slice, with its long cut side towards the child.
  const tri = (k = 1) => round([[-W * k, 0.42], [W * k, 0.42], [0, 0.42 - (D + 0.25) * k]], 0.09).map(([x, z]) => [x, -z]);
  const slab = (y0, y1, mat, k, o) => m.ext({ pts: tri(k), axis: 'y', from: y0, to: y1, bevel: 0.02, mat, ...o });
  const under = [];
  const put = (tag, fn) => { fn({ tag, over: [...under] }); under.push(tag); };
  const bread = (y, tag) => { put(tag, (o) => slab(y, y + 0.25, crust, 1, o)); m.paint({ p: rect(-W + 0.19, y + 0.03, W - 0.19, y + 0.22).map(q => [...q, 0.42]), n: [0, 0, 1], mat: crumb }); for (let i = 0; i < 34; i++) m.paint({ p: circle(0.012 + 0.008 * Math.sin(i * 5), 8, -W + 0.16 + ((i * 0.618) % 1) * 2 * (W - 0.16), y + 0.06 + ((i * 0.37) % 1) * 0.14).map(q => [...q, 0.42]), n: [0, 0, 1], mat: paint('#b99a62'), opacity: 0.7 }); };
  const wavy = (y, amp, k, mat, tag, turns) => put(tag, (o) => mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: 91 }, (_, j) => { const u = j / 90, x = (u * 2 - 1) * (W * k), v = i / 8; return [x * (1 - 0.15 * v), y + amp * v * Math.sin(u * turns) - 0.04 * v, 0.3 + 0.2 * v + 0.035 * v * Math.cos(u * turns * 1.3)]; })), { mat, ring: false, ...o }));
  m.part('bread', () => bread(0, 'low'));
  m.part('filling', () => {
    put('ham', (o) => slab(0.25, 0.32, ham, 1.01, o)); wavy(0.36, 0.05, 1.02, ham, 'hamedge', 34);
    put('cheese', (o) => slab(0.36, 0.44, cheese, 1.05, o));
    for (const x of [-0.78, 0, 0.78]) put(`tom${x}`, (o) => { m.ext({ pts: [...Array.from({ length: 21 }, (_, i) => { const a = Math.PI - (i / 20) * Math.PI; return [x + 0.41 * Math.cos(a), 0.42 * Math.sin(a) - 0.47]; })].reverse(), axis: 'y', from: 0.44, to: 0.56, bevel: 0.02, mat: toms, ...o }); });
    wavy(0.62, 0.075, 1.06, leaf, 'leaf', 41); put('leaf2', (o) => slab(0.57, 0.63, leaf, 0.98, o));
  });
  m.part('bread', () => bread(0.66, 'top'));
  m.part('stick', () => { m.rod([0, 0.9, -0.15], [0, 1.5, -0.15], 0.018, paint('#c9a56c', 0.1), { over: 'top', tag: 'stick' }); oval(m, [0, 1.12, -0.15], [0.13, 0.17, 0.13], { color: '#5f7d1e', gloss: 0.7 }, { n: 26, rows: 14, over: ['stick', 'top'] }); });
  return m;
}

export const views = {
  topics: ['sandwich', 'sandwiches'],
  whole: { says: 'A sandwich is food between two slices of bread.' },
  parts: {
    says: 'Bread, ham, cheese, tomato, lettuce, bread. Everything stacks up in order.',
    shows: [
      { name: 'Top bread', hue: 'amber', of: [(s) => s.tag === 'top'], tells: 'It goes on last.', at: [-0.27, 0.78, -0.12] },
      { name: 'Lettuce', hue: 'cyan', of: [(s) => s.tag === 'leaf', (s) => s.tag === 'leaf2'], tells: 'It is a crunchy leaf.', at: [-0.95, 0.46, 0.13] },
      { name: 'Tomato', hue: 'pink', of: [(s) => /^tom/.test(s.tag)], tells: 'It is juicy.', at: [-1.1, 0.41, 0.17] },
      { name: 'Cheese', hue: 'orange', of: [(s) => s.tag === 'cheese'], tells: 'It is made from milk.', at: [-1.3, 0.21, -0.16] },
      { name: 'Ham', hue: 'purple', of: [(s) => s.tag === 'ham', (s) => s.tag === 'hamedge'], tells: 'It is a thin slice of meat.', at: [-0.84, 0.18, 0.13] },
      { name: 'Bottom bread', hue: 'blue', of: [(s) => s.tag === 'low'], tells: 'It goes down first.', at: [-1.08, -0.09, -0.11] },
    ],
  },
};
