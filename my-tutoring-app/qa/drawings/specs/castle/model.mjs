/** A stone castle with a tower at each corner, a gatehouse and a bridge over the moat. Metres divided by ten. */
import { at, circle, rect, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, decal, turned } from '../../kit/shapes.mjs';

export const view = { from: [-4.6, 5.4, 11], to: [0, 1.0, 0], fov: 25, size: 950 };
const stone = paint('#98a0ac', 0.1), pale = paint('#aab2bd', 0.1), roof = paint('#2a5a9c', 0.3), wood = paint('#7a4a26', 0.2), red = { color: '#c4141e', gloss: 0.15 }, dark = paint('#232a36', 0.1);
const W = 1.35, D = 1.1;

export function build() {
  const m = new Model(), teeth = (x0, x1, z0, z1, y, tag, over) => { const n = Math.max(1, Math.round(Math.max(x1 - x0, z1 - z0) / 0.24)); for (let i = 0; i < n; i++) { const u = (i + 0.25) / n, v = (i + 0.75) / n, long = x1 - x0 > z1 - z0; m.box({ x: long ? [x0 + (x1 - x0) * u, x0 + (x1 - x0) * v] : [x0, x1], y: [y, y + 0.14], z: long ? [z0, z1] : [z0 + (z1 - z0) * u, z0 + (z1 - z0) * v], bevel: 0.012, mat: pale, tag, over }); } };
  m.part('moat', () => { m.ext({ pts: circle(1, 72).map(([x, y]) => [x * 2.3, y * 2.0]), axis: 'y', from: -0.06, to: 0, mat: { color: '#2f86c4', gloss: 0.8 }, tag: 'moat' }); });
  m.part('grass', () => m.ext({ pts: circle(1, 72).map(([x, y]) => [x * 1.98, y * 1.62]), axis: 'y', from: -0.02, to: 0.04, bevel: 0.02, mat: paint('#4f8a34', 0.05), over: 'moat', tag: 'grass' }));
  const g = ['moat', 'grass'], tower = (r, h, tag, over) => m.part('towers', () => turned(m, [[r * 1.06, 0.03], [r, 0.12], [r, h], [r * 1.18, h + 0.12], [r * 1.18, h + 0.24], [0.001, h + 0.24]], { n: 48, mat: stone, tag, over }));
  const spot = (x, z, h, tag, over) => m.move(at(x, 0, z), () => { tower(0.34, h, tag, over); m.part('windows', () => decal(m, rect(-0.42, h - 0.42, -0.14, h - 0.14), [-0.28, h - 0.28], (a, y) => [0.345 * Math.sin(a), y, 0.345 * Math.cos(a)], dark, { over: [...over, tag] })); m.part('roofs', () => turned(m, [[0.46, h + 0.22], [0.44, h + 0.26], [0.001, h + 1.0]], { n: 48, mat: roof, over: [...over, tag], tag: `${tag}r` })); m.part('flags', () => { m.rod([0, h + 0.95, 0], [0, h + 1.36, 0], 0.014, dark, { n: 8, over: [...over, `${tag}r`] }); mesh(m, Array.from({ length: 9 }, (_, i) => { const u = i / 8; return [0, 0.5, 1].map(v => [0.015 + 0.36 * u, h + 1.13 + 0.2 * v + 0.02 * Math.sin(u * 6), 0.05 * Math.sin(u * 6)]); }), { mat: red, ring: false, over: [...over, `${tag}r`] }); }); });
  spot(-W, -D, 1.55, 'tb1', g); spot(W, -D, 1.55, 'tb2', g);
  const back = [...g, 'tb1', 'tb2', 'tb1r', 'tb2r'];
  m.part('walls', () => { m.box({ x: [-W, W], y: [0.03, 1.0], z: [-D - 0.1, -D + 0.1], mat: stone, over: back, tag: 'wb' }); teeth(-W + 0.35, W - 0.35, -D - 0.1, -D + 0.1, 1.0, 'wbt', [...back, 'wb']); for (const s of [1, -1]) { m.box({ x: [s * W - 0.1, s * W + 0.1], y: [0.03, 1.0], z: [-D, D], mat: stone, over: [...back, 'wb', 'wbt'], tag: `ws${s}` }); teeth(s * W - 0.1, s * W + 0.1, -D + 0.35, D - 0.35, 1.0, `wst${s}`, [...back, 'wb', 'wbt', `ws${s}`]); } });
  const mid = [...back, 'wb', 'wbt', 'ws1', 'ws-1', 'wst1', 'wst-1'];
  m.part('keep', () => { m.box({ x: [-0.42, 0.42], y: [0.03, 1.75], z: [-0.55, 0.15], bevel: 0.02, mat: pale, over: mid, tag: 'keep' }); teeth(-0.42, 0.42, 0.05, 0.15, 1.75, 'keept', [...mid, 'keep']); teeth(-0.42, -0.32, -0.55, 0.15, 1.75, 'keept', [...mid, 'keep']); for (const x of [-0.2, 0.2]) m.paint({ p: rect(x - 0.06, 1.25, x + 0.06, 1.5).map(q => [...q, 0.15]), n: [0, 0, 1], mat: dark }, m.solids.find(s => s.tag === 'keep')); });
  const k = [...mid, 'keep', 'keept'];
  m.part('walls', () => { m.box({ x: [-W, W], y: [0.03, 1.0], z: [D - 0.1, D + 0.1], mat: stone, over: k, tag: 'wf' }); teeth(-W + 0.3, -0.5, D - 0.1, D + 0.1, 1.0, 'wft', [...k, 'wf']); teeth(0.5, W - 0.3, D - 0.1, D + 0.1, 1.0, 'wft', [...k, 'wf']); });
  const f = [...k, 'wf', 'wft'];
  m.part('gate', () => { m.box({ x: [-0.46, 0.46], y: [0.03, 1.25], z: [D - 0.15, D + 0.2], bevel: 0.02, mat: pale, over: f, tag: 'house' }); teeth(-0.46, 0.46, D + 0.1, D + 0.2, 1.25, 'houset', [...f, 'house']); m.ext({ pts: [[-0.26, 0.04], [0.26, 0.04], [0.26, 0.55], ...Array.from({ length: 11 }, (_, i) => [0.26 * Math.cos(((i + 1) / 12) * Math.PI), 0.55 + 0.26 * Math.sin(((i + 1) / 12) * Math.PI)]), [-0.26, 0.55]], from: D + 0.2, to: D + 0.215, mat: dark, over: [...f, 'house'], tag: 'hole' }); for (const x of [-0.16, -0.05, 0.06, 0.17]) m.box({ x: [x - 0.014, x + 0.014], y: [0.36, 0.76], z: [D + 0.215, D + 0.23], mat: paint('#8b94a2', 0.5), over: [...f, 'house', 'hole'] }); m.box({ x: [-0.25, 0.25], y: [0.46, 0.49], z: [D + 0.215, D + 0.232], mat: paint('#8b94a2', 0.5), over: [...f, 'house', 'hole'] }); });
  m.part('bridge', () => { m.box({ x: [-0.3, 0.3], y: [0.04, 0.1], z: [D + 0.2, D + 1.2], bevel: 0.012, mat: wood, over: [...f, 'house', 'hole'], tag: 'bridge' }); for (const x of [-0.27, 0.27]) m.rod([x, 0.1, D + 1.1], [x, 0.92, D + 0.2], 0.012, dark, { n: 8, over: [...f, 'house', 'hole', 'bridge', 'houset'] }); });
  for (const [s, x] of [['tf1', -W], ['tf2', W]]) spot(x, D, 1.55, s, f);
  return m;
}

export const views = {
  topics: ['castle', 'castles'],
  whole: { says: 'A castle kept people safe long ago.' },
  parts: {
    says: 'Thick walls and deep water kept enemies out. Guards looked out from the towers.',
    shows: [
      { name: 'Flags', hue: 'pink', of: ['flags'], tells: 'They show who lives here.', at: [-0.8, 2.42, -0.25] },
      { name: 'Towers', hue: 'blue', of: ['towers', 'roofs', 'windows'], tells: 'They are high, so guards can see far.', at: [-0.93, 1.28, -0.19] },
      { name: 'Walls', hue: 'purple', of: ['walls'], tells: 'They are thick, strong stone.', at: [-0.34, 0.15, 0.04] },
      { name: 'Keep', hue: 'orange', of: ['keep'], tells: 'It is the safest place, in the middle.', at: [-0.06, 1.46, 0.08] },
      { name: 'Gate', hue: 'amber', of: ['gate', 'bridge'], tells: 'It opens to let friends in.', at: [-0.12, 0.47, 1.42] },
      { name: 'Moat', hue: 'cyan', of: ['moat'], tells: 'It is water all round the castle.', at: [-1.98, -0.39, -0.68] },
    ],
  },
};
