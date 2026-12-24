/** A birthday cake with three candles. Decimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, oval, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 4.2, 8], to: [0, 0.88, 0], fov: 24, size: 1000 };
const sponge = paint('#c98a3e', 0.08), icing = { color: '#d9628f', gloss: 0.5 }, cream = { color: '#e8e2d6', gloss: 0.3 }, stick = ['#1f7fd0', '#e0a106', '#2f9a4a'], bits = ['#1f7fd0', '#e8b010', '#2f9a4a', '#f2f4f8', '#c01528'].map(c => paint(c, 0.5));

export function build(t = 0) {
  const m = new Model(), R = 1.12, H = 0.92, N = 90, w = 2 * Math.PI * t;
  m.part('plate', () => turned(m, smooth([[0.001, 0], [0.8, 0], [1.1, 0.04], [1.5, 0.12], [1.52, 0.15], [1.45, 0.16], [1.1, 0.1], [0.001, 0.1]], 26), { mat: { color: '#c3ccd8', gloss: 0.8 }, tag: 'plate' }));
  m.part('cake', () => turned(m, [[1.02, 0.1], [R, 0.12], [R, 0.35], [R, 0.6], [R, H], [0.001, H]], { mat: sponge, over: 'plate', tag: 'cake', n: 48 }));
  m.part('cream', () => { for (let i = 0; i < 26; i++) { const a = (i / 26) * 2 * Math.PI; if (Math.sin(a) < -0.3) continue; oval(m, [1.17 * Math.cos(a), 0.2, 1.17 * Math.sin(a)], [0.12, 0.11, 0.12], cream, { n: 18, rows: 10, over: ['plate', 'cake'], tag: 'cream' }); } });
  // The icing lies on top and runs down the side in drips.
  m.part('icing', () => { const low = (a) => 0.66 - 0.13 * Math.sin(9 * a) - 0.07 * Math.sin(5 * a + 1), S = R + 0.05;
    const side = Array.from({ length: 9 }, (_, i) => (a) => { const u = i / 8; return [S - 0.045 * (1 - u) ** 4 , low(a) + (H - 0.02 - low(a)) * u]; }), edge = [[S - 0.015, H + 0.05], [S - 0.07, H + 0.085], [S - 0.2, H + 0.1], [0.6, H + 0.1], [0.3, H + 0.1], [0.001, H + 0.1]].map(q => () => q);
    mesh(m, [...side, ...edge].map(f => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, [r, y] = f(a); return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: icing, over: ['cake', 'cream', 'plate'], tag: 'icing' });
    for (let i = 0; i < 46; i++) { const a = i * 2.39996, r = 1.0 * Math.sqrt((i + 0.5) / 46), b = i * 1.7, x = r * Math.cos(a), z = r * Math.sin(a); if (Math.abs(z) < 0.12 && [-0.5, 0, 0.5].some(q => Math.abs(q - x) < 0.13)) continue; m.hose({ pts: [[x - 0.035 * Math.cos(b), H + 0.115, z - 0.035 * Math.sin(b)], [x + 0.035 * Math.cos(b), H + 0.115, z + 0.035 * Math.sin(b)]], r: 0.016, mat: bits[i % 5], over: ['icing', 'cake', 'cream'], noShadow: true, tag: 'bits' }); }
  });
  m.part('candles', () => [-0.5, 0, 0.5].forEach((x, i) => {
    const o = { over: ['icing', 'bits', 'cake', 'cream'] }, y = H + 0.1, z = i === 1 ? -0.12 : 0.05, k = 1 + 0.12 * Math.sin(w + i * 2.1), lean = 0.035 * Math.sin(w + i * 1.3 + 1);
    m.rod([x, y, z], [x, y + 0.62, z], 0.055, paint(stick[i], 0.4), { ...o, tag: 'wax' });
    m.rod([x, y + 0.62, z], [x, y + 0.7, z], 0.01, M.black, { over: ['wax', 'icing', 'cake', 'bits'], tag: 'wick' });
    const flame = (s, c, g, tag, over) => turned(m, smooth([[0.001, 0], [0.055, 0.05], [0.075, 0.13], [0.045, 0.25], [0.001, 0.38]], 14).map(([r, h]) => [r * s, h * s * k]), { n: 20, mat: { color: c, glow: g, gloss: 0 }, noShadow: true, over, tag });
    m.move(at(x, y + 0.65, z, lean * 180), () => flame(1, '#ff8a10', 1.1, `flame${i}`, ['wax', 'wick', 'icing', 'bits', 'cake']));
    m.move(at(x, y + 0.67, z + 0.06, lean * 180), () => flame(0.58, '#ffe27a', 1.4, undefined, [`flame${i}`, 'wax', 'wick', 'icing', 'cake']));
  }));
  return m;
}
export const motion = { seconds: 1.6, frames: 16, build };

/** Two rounds of cake with jam and cream between them. */
function layered(m) {
  const pale = paint('#c3ccd8', 0.2), R = 1.1, slab = (y0, y1, r, part, over) => m.part(part, () => turned(m, [[r - 0.04, y0], [r, y0 + 0.02], [r, y1 - 0.02], [r - 0.04, y1], [0.001, y1]], { n: 72, mat: pale, over, tag: part }));
  slab(0.12, 0.44, R, 'low cake'); slab(0.44, 0.52, R + 0.01, 'jam', 'low cake'); slab(0.52, 0.62, R + 0.02, 'filling', ['low cake', 'jam']); slab(0.62, 0.92, R, 'high cake', ['low cake', 'jam', 'filling']);
}

export const views = {
  topics: ['birthday cake', 'birthday cakes', 'layer cake', 'bake a cake', 'baking a cake', 'a cake'],
  whole: { says: 'Blow out the candles!' },
  parts: {
    says: 'The cake is covered in icing. Count the candles to see how old you are.',
    shows: [
      { name: 'Candles', hue: 'cyan', of: ['candles'], tells: 'They burn until you blow them out.', at: [-0.49, 1.71, -0.1] },
      { name: 'Icing', hue: 'pink', of: ['icing'], tells: 'It is sweet and smooth.', at: [0.2, 0.66, 0.19] },
      { name: 'Cake', hue: 'amber', of: ['cake'], tells: 'It is soft and baked in the oven.', at: [-0.29, 0.09, 0.12] },
      { name: 'Cream', hue: 'purple', of: ['cream'], tells: 'It is squeezed out in little puffs.', at: [-0.06, -0.08, 0.68] },
      { name: 'Plate', hue: 'blue', of: ['plate'], tells: 'It holds the cake.', at: [-1.39, -0.08, -0.15] },
    ],
  },
  inside: {
    says: 'Under the icing there are layers: cake, jam, cream and cake again.',
    build: () => { const m = build(); layered(m); return m; },
    shows: [
      { name: 'Top cake', hue: 'amber', of: ['high cake'], tells: 'It is a round of soft cake.', at: [0.02, 0.72, 0.04] },
      { name: 'Cream', hue: 'cyan', of: ['filling'], tells: 'It is soft and sticks the layers.', at: [0.1, 0.11, 0.21] },
      { name: 'Jam', hue: 'pink', of: ['jam'], tells: 'It is sweet, sticky fruit.', at: [0.08, 0.01, 0.21] },
      { name: 'Bottom cake', hue: 'orange', of: ['low cake'], tells: 'It holds up all the rest.', at: [0.03, -0.2, 0.22] },
    ],
  },
};
