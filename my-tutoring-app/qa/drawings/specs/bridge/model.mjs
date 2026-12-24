/** A suspension bridge. Metres divided by a hundred. */
import { rect, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';

export const view = { from: [-4.4, 3.4, 11], to: [0, 0.72, 0], fov: 27, size: 1000 };
const red = paint('#b8321c', 0.3), road = paint('#3b4250', 0.1), stone = paint('#98a0ac', 0.1), cable = paint('#c4492c', 0.3), X = 1.35, H = 1.95, DECK = 0.62, Z = 0.2, END = 2.55;
const hang = (x) => (Math.abs(x) <= X ? DECK + 0.14 + (H - DECK - 0.14) * (x / X) ** 2 : DECK + 0.03 + (H - DECK - 0.03) * (1 - (Math.abs(x) - X) / (END - X)) ** 1.25);

export function build() {
  const m = new Model(), g = ['water', 'bank'];
  m.part('water', () => m.box({ x: [-2.75, 2.75], y: [-0.1, 0], z: [-0.95, 0.95], bevel: 0.02, mat: { color: '#2f86c4', gloss: 0.8 }, tag: 'water' }));
  m.part('banks', () => { for (const s of [-1, 1]) m.box({ x: s < 0 ? [-2.75, -2.1] : [2.1, 2.75], y: [-0.1, DECK - 0.06], z: [-0.7, 0.7], bevel: 0.06, mat: paint('#5f7f45', 0.05), over: 'water', tag: 'bank' }); });
  m.part('feet', () => { for (const s of [-1, 1]) m.box({ x: [s * X - 0.2, s * X + 0.2], y: [-0.04, 0.2], z: [-0.42, 0.42], bevel: 0.03, mat: stone, over: g, tag: 'foot' }); });
  const side = (z, near, over) => {
    m.part('cables', () => { tube(m, Array.from({ length: 61 }, (_, i) => { const x = -END + (i / 60) * 2 * END; return [x, hang(x), z]; }), 0.026, cable, { n: 10, over, tag: near ? 'cn' : 'cf', noShadow: true }); });
    m.part('hangers', () => { for (let i = -15; i <= 15; i++) { const x = i * 0.155; if (Math.abs(Math.abs(x) - X) < 0.06) continue; if (hang(x) - DECK > 0.08) m.rod([x, DECK, z], [x, hang(x), z], 0.009, cable, { n: 6, over, tag: near ? 'hn' : 'hf', noShadow: true }); } });
  };
  const towers = (z, tag, over) => m.part('towers', () => { for (const s of [-1, 1]) m.box({ x: [s * X - 0.07, s * X + 0.07], y: [0.18, H + 0.06], z: [z - 0.06, z + 0.06], bevel: 0.012, mat: red, over, tag }); });
  towers(-Z - 0.03, 'tf', [...g, 'foot']);
  side(-Z, false, [...g, 'tf', 'foot']);
  m.part('towers', () => { for (const s of [-1, 1]) for (const y of [0.4, 1.05, 1.5, H - 0.04]) m.box({ x: [s * X - 0.05, s * X + 0.05], y: [y - 0.05, y + 0.05], z: [-Z, Z], bevel: 0.01, mat: red, over: [...g, 'tf', 'foot', ...(y > 0.6 ? ['deck', 'cf', 'hf'] : [])], tag: 'beam' }); });
  m.part('road', () => { m.box({ x: [-2.75, 2.75], y: [DECK - 0.07, DECK], z: [-Z + 0.02, Z - 0.02], bevel: 0.008, mat: road, over: [...g, 'tf', 'cf', 'hf', 'foot'], tag: 'deck' }); for (let x = -2.6; x < 2.6; x += 0.26) m.paint({ p: rect(x, -0.008, x + 0.13, 0.008).map(([a, b]) => [a, DECK, b]), n: [0, 1, 0], mat: paint('#e9edf2') }); m.box({ x: [-2.75, 2.75], y: [DECK - 0.09, DECK + 0.03], z: [Z - 0.02, Z], mat: red, over: [...g, 'tf', 'cf', 'hf', 'deck', 'foot'], tag: 'rail' }); });
  side(Z, true, [...g, 'tf', 'cf', 'hf', 'deck', 'rail', 'foot', 'beam', 'tn']);
  towers(Z + 0.03, 'tn', [...g, 'tf', 'cf', 'hf', 'deck', 'rail', 'foot', 'beam']);
  return m;
}

export const views = {
  topics: ['bridge', 'bridges'],
  whole: { says: 'A bridge takes the road over the water.' },
  parts: {
    says: 'The road hangs from the cables. The tall towers hold the cables up.',
    shows: [
      { name: 'Towers', hue: 'pink', of: ['towers'], tells: 'They are tall and hold up everything.', at: [-1.26, 0.26, -0.28] },
      { name: 'Main cables', hue: 'amber', of: ['cables'], tells: 'They are thick ropes made of steel.', at: [1.89, 0.96, 0.8] },
      { name: 'Hangers', hue: 'cyan', of: ['hangers'], tells: 'They hang the road from the cables.', at: [-1.49, 0.59, -0.52] },
      { name: 'Road', hue: 'purple', of: ['road'], tells: 'It is where the cars go.', at: [-2.5, 0.34, -0.84] },
      { name: 'Feet', hue: 'orange', of: ['feet'], tells: 'They stand on hard rock under the water.', at: [-1.37, -0.06, -0.51] },
    ],
  },
};
