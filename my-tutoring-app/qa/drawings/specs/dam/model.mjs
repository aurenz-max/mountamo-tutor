/** A dam with its lake on the left, and the power house and river on the right. Metres divided by forty. */
import { at, turnY, rect, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { flow, stepOf } from '../../kit/workings.mjs';
import { smooth, mesh, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.0, 4.2, 10], to: [0, 0.55, 0], fov: 27, size: 1000 };
const wall = paint('#aab1bb', 0.1), water = { color: '#2f86c4', gloss: 0.8 }, land = paint('#5f7f45', 0.05), rock = paint('#7d828b', 0.08), D = 0.95;

export function build() {
  const m = new Model(), side = (x, h) => m.ext({ pts: rect(x[0], 0, x[1], h), from: -D, to: D, mat: rock });
  m.part('ground', () => m.box({ x: [-2.5, 2.5], y: [-0.5, 0], z: [-D, D], bevel: 0.02, mat: paint('#7a5637', 0.05), tag: 'ground' }));
  m.part('lake', () => { m.ext({ pts: [[-2.5, 0], [-0.32, 0], [-0.32, 1.4], [-2.5, 1.4]], from: -D, to: D, mat: water, over: 'ground', tag: 'lake' }); m.paint({ p: smooth(Array.from({ length: 9 }, (_, i) => [-2.4 + i * 0.25, 1.33 + 0.02 * Math.sin(i * 2), D]), 30), n: [0, 0, 1], mat: paint('#9cd4f2'), width: 0.02 }); });
  m.part('river', () => { m.ext({ pts: rect(0.75, 0, 2.5, 0.2), from: -D, to: D, mat: water, over: 'ground', tag: 'river' }); });
  m.part('dam', () => { m.ext({ pts: [[-0.34, 0], [0.8, 0], [0.62, 0.35], [0.06, 1.45], [0.06, 1.68], [-0.34, 1.68]], from: -D - 0.04, to: D + 0.04, bevel: 0.02, mat: wall, over: ['ground', 'lake', 'river'], tag: 'dam' }); m.box({ x: [-0.4, 0.12], y: [1.66, 1.74], z: [-D - 0.06, D + 0.06], bevel: 0.015, mat: paint('#c4cad2', 0.1), over: ['dam', 'lake'], tag: 'road' }); });
  m.part('power house', () => { m.box({ x: [0.78, 1.35], y: [0.1, 0.72], z: [-0.55, 0.55], bevel: 0.02, mat: paint('#c9784a', 0.1), over: ['ground', 'river', 'dam'], tag: 'house' }); m.box({ x: [0.74, 1.39], y: [0.72, 0.79], z: [-0.6, 0.6], bevel: 0.015, mat: paint('#4a5568', 0.2), over: ['house', 'dam', 'river'], tag: 'roof' }); for (const x of [0.92, 1.07, 1.22]) m.paint({ p: rect(x - 0.05, 0.38, x + 0.05, 0.6).map(q => [...q, 0.55]), n: [0, 0, 1], mat: { color: '#ffd978', glow: 0.5, gloss: 0.5 } }, m.solids.find(s => s.tag === 'house')); });
  m.part('wires', () => { const o = { over: ['ground', 'river', 'house', 'roof', 'dam', 'lake'], noShadow: true }, steel = paint('#5a6472', 0.4), x = 2.05; for (const [dx, dz] of [[-0.14, 0.14], [0.14, 0.14], [0.14, -0.14], [-0.14, -0.14]]) m.rod([x + dx, 0.2, dz], [x, 1.5, 0], 0.016, steel, { n: 6, ...o }); for (const y of [1.02, 1.28]) m.rod([x, y, -0.3], [x, y, 0.3], 0.016, steel, { n: 6, ...o }); for (const z of [-0.28, 0.28]) m.hose({ pts: smooth([[1.3, 0.79, z], [1.65, 0.9, z], [x, 1.28, z]], 12), r: 0.01, mat: steel, ...o }); });
  return m;
}
/** Water falls down a big pipe and spins the turbine. Its shaft spins the generator, which makes electricity. */
function inside(m, { t, loop } = {}) {
  const pale = paint('#c3ccd8', 0.5), down = smooth([[-0.75, 0.62, 0], [-0.3, 0.6, 0], [0.2, 0.36, 0], [0.75, 0.13, 0], [1.0, 0.1, 0]], 30), out = smooth([[1.12, 0.08, 0], [1.4, 0.04, 0], [1.8, 0.1, 0]], 14);
  m.part('pipe', () => { tube(m, down, 0.11, pale, { n: 24, tag: 'pipe', noShadow: true }); tube(m, out, 0.09, pale, { n: 20, tag: 'pipe', noShadow: true }); });
  for (const [path, z] of [[down, 0.11], [out, 0.09]]) flow(m, 'pipe', path.map(p => [p[0], p[1], z]), { t, loop, gap: 0.2, r: 0.045, over: ['pipe', 'ground', 'lake', 'river', 'dam', 'road', 'house', 'roof'] });
  // The bolts on top of the generator show that it turns with the turbine.
  const turning = stepOf(t, loop, 9);
  m.part('turbine', () => m.move(at(1.06, 0.12, 0), () => { turned(m, [[0.07, -0.08], [0.09, 0], [0.07, 0.08]], { n: 24, mat: pale, over: 'pipe', tag: 'hub', noShadow: true }); for (let i = 0; i < 9; i++) m.move(turnY(i * 40 + turning), () => mesh(m, [[0.08, -0.07, -0.03], [0.24, -0.09, -0.06]].map(([x, y, z]) => [[x, y, z], [x, -y, -z]]), { mat: pale, ring: false, over: ['pipe', 'hub'], noShadow: true, loop })); }));
  m.part('shaft', () => m.rod([1.06, 0.2, 0], [1.06, 0.42, 0], 0.035, pale, { over: ['pipe', 'hub'], noShadow: true }));
  m.part('generator', () => m.move(at(1.06, 0, 0), () => turned(m, [[0.2, 0.4], [0.22, 0.42], [0.22, 0.62], [0.2, 0.64], [0.001, 0.64]], { n: 40, mat: pale, over: 'pipe', tag: 'generator', noShadow: true })));
  m.part('generator', () => m.move(at(1.06, 0.64, 0), () => { for (let i = 0; i < 9; i++) m.move(turnY(i * 40 + turning), () => m.rod([0.14, 0, 0], [0.14, 0.02, 0], 0.024, paint('#4a5568', 0.3), { n: 10, over: 'generator', noShadow: true, loop })); }));
  for (const z of [-0.28, 0.28]) flow(m, 'wires', smooth([[1.3, 0.79, z], [1.65, 0.9, z], [2.05, 1.28, z]], 12), { t, loop, gap: 0.2, r: 0.022, over: ['house', 'roof', 'dam', 'lake', 'river', 'ground'] });
}

export const views = {
  topics: ['dam', 'dams', 'hydropower', 'hydroelectric', 'water power'],
  whole: { says: 'A dam holds back a river and makes a lake.' },
  parts: {
    says: 'The wall is thick at the bottom, because deep water pushes hardest.',
    shows: [
      { name: 'Lake', hue: 'blue', of: ['lake'], tells: 'It is water held back by the wall.', at: [-1.59, 0.62, -0.02] },
      { name: 'Dam', hue: 'purple', of: ['dam'], tells: 'It is thickest at the bottom.', at: [-0.08, 0.53, 0.25] },
      { name: 'Power house', hue: 'orange', of: ['power house'], tells: 'It makes electricity from moving water.', at: [1.07, 0.44, 0.05] },
      { name: 'Wires', hue: 'amber', of: ['wires'], tells: 'They take electricity to our homes.', at: [2.04, 0.94, 0.03] },
      { name: 'River', hue: 'cyan', of: ['river'], tells: 'It flows on from the dam.', at: [2.33, -0.01, 0.25] },
    ],
  },
  inside: {
    says: 'Water rushes down the pipe and spins the turbine. That turns the generator, and the generator makes electricity.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 6, frames: 24, build: (t) => { const m = build(); inside(m, { t, loop: 18 }); return m; } },
    shows: [
      { name: 'Pipe', hue: 'cyan', of: ['pipe'], tells: 'It carries fast water down.', at: [0.27, 0.29, -0.18] },
      { name: 'Turbine', hue: 'pink', of: ['turbine'], tells: 'It is a wheel the water spins.', at: [1.01, 0.09, 0] },
      { name: 'Generator', hue: 'orange', of: ['generator', 'shaft'], tells: 'It makes electricity when it spins.', at: [1.07, 0.49, -0.02] },
      { name: 'Wires', hue: 'amber', of: ['wires'], tells: 'They take electricity to our homes.', at: [2.04, 0.94, 0.03] },
    ],
  },
};
