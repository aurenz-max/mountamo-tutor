/** A blue bucket of water. Decimetres divided by 1.5. */
import { Model, at, circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, tube, turned, vessel } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.8, 7.8], to: [0, 0.98, 0], fov: 23, size: 850 };
const blue = paint('#1560b4', 0.6), inside = paint('#0e4484', 0.35), steel = paint('#9aa5b2', 0.7);

export function build() {
  const m = new Model(), R = (y) => 0.68 + 0.27 * (y / 1.6), full = 1.3, T = 1.6;
  vessel(m, { out: [[0.001, 0], [0.64, 0], [0.68, 0.04], [R(0.8), 0.8], [R(T), T]], inn: [[R(T) - 0.03, T], [R(1.4) - 0.04, 1.4], [R(1.1) - 0.04, 1.1]], mat: blue, inside, n: 72, tag: 'inside', part: 'bucket' });
  m.solids.at(-1).tag = 'wall';
  m.part('water', () => turned(m, [[R(full) - 0.03, full], [0.5, full + 0.01], [0.001, full + 0.012]], { n: 72, mat: { color: '#2f93cf', gloss: 0.9, skin: ([x, , z]) => mix(linear('#2585c2'), linear('#8fd0ee'), 0.3 + 0.35 * Math.sin(Math.hypot(x + 0.15, z - 0.1) * 16)) }, over: 'inside', tag: 'water' }));
  m.solids.find(s => s.tag === 'wall').over = ['inside', 'water'];
  const o = ['wall', 'inside', 'water'];
  m.part('rim', () => tube(m, circle(R(T) + 0.005, 72).map(([x, z]) => [x, T, z]), 0.05, blue, { n: 14, loop: true, up: [0, 1, 0], over: o, tag: 'rim' }));
  m.part('bands', () => { for (const y of [1.34, 0.3]) turned(m, [[R(y - 0.04), y - 0.04], [R(y) + 0.025, y - 0.02], [R(y) + 0.025, y + 0.02], [R(y + 0.04), y + 0.04]], { n: 72, mat: blue, over: o, tag: 'band' }); });
  // The handle has fallen forward over the front.
  m.part('handle', () => { const h = [...o, 'rim', 'band'], y = 1.42; for (const s of [-1, 1]) m.move(at(s * (R(y) + 0.03), y, 0).multiply(at(0, 0, 0, s * -90)), () => m.lathe({ line: [[0.1, -0.02], [0.1, 0.03], [0.05, 0.06]], n: 24, mat: steel, over: h, tag: 'ear' })); const arc = Array.from({ length: 37 }, (_, i) => { const a = (i / 36) * Math.PI, k = Math.sin(a) * 1.25; return [Math.cos(a) * (R(y) + 0.07), y + k * Math.sin(rad(66)) , -k * Math.cos(rad(66))]; }); m.hose({ pts: arc, r: 0.03, mat: steel, over: [...h, 'ear'], tag: 'wire' }); tube(m, arc.slice(14, 23), 0.075, paint('#d8dde4', 0.3), { n: 18, over: 'wire' }); });
  return m;
}

export const views = {
  topics: ['bucket', 'buckets', 'pail', 'pails'],
  whole: { says: 'A bucket carries water.' },
  parts: {
    says: 'Lift the bucket by its handle. The sides keep the water in.',
    shows: [
      { name: 'Handle', hue: 'amber', of: ['handle'], tells: 'It is for lifting.', at: [-0.32, 2.5, -0.49] },
      { name: 'Rim', hue: 'pink', of: ['rim'], tells: 'It is the strong top edge.', at: [0.1, 1.33, 0.12] },
      { name: 'Water', hue: 'cyan', of: ['water'], tells: 'It stays in because there are no holes.', at: [0.07, 1.44, -0.03] },
      { name: 'Bucket', hue: 'blue', of: ['bucket', 'bands', 'body'], tells: 'It is wide at the top for pouring.', at: [0, 0.52, 0.12] },
    ],
  },
};
