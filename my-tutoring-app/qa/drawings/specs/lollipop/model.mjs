/** A swirly lollipop. Centimetres divided by two. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 1.4, 9], to: [0.02, 0.35, 0], fov: 23, size: 800 }, ground = false;
const cols = ['#cf1f3a', '#e8e2d8', '#e0a00c', '#1f86cc', '#e8e2d8', '#7a3cb0'].map(linear);

export function build() {
  const m = new Model(), R = 1.08, Y = 1.05;
  m.part('stick', () => m.rod([0, -1.75, 0], [0, 0.5, 0], 0.065, paint('#dcd8cc', 0.2), { tag: 'stick', n: 24 }));
  // The colours curl out from the middle.
  const skin = ([x, y]) => { const r = Math.hypot(x, y - Y), a = Math.atan2(y - Y, x), k = (((a / (2 * Math.PI)) * 6 + r * 2.6) % 6 + 6) % 6, i = Math.floor(k), f = k - i; return f > 0.9 ? mix(cols[i], cols[(i + 1) % 6], (f - 0.9) * 10) : cols[i]; };
  m.move(at(0, 0, 0), () => m.part('sweet', () => { const rows = 46, n = 132; mesh(m, Array.from({ length: rows }, (_, i) => { const v = 0.003 + (i / (rows - 1)) * (Math.PI * 0.62), r = R * Math.sin(Math.min(v, Math.PI / 2)) ** 0.95 * (v > Math.PI / 2 ? Math.cos((v - Math.PI / 2) * 0.6) : 1), z = 0.24 * Math.cos(v); return Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI; return [r * Math.cos(a), Y + r * Math.sin(a), z]; }); }), { mat: { color: '#cf1f3a', gloss: 0.85, skin }, over: 'stick', tag: 'sweet' }); }));
  m.part('bow', () => { const o = { over: ['stick', 'sweet'] }, rib = paint('#c4141e', 0.4), y = -0.2; for (const s of [-1, 1]) { tube(m, smooth([[0, y, 0.09], [s * 0.26, y + 0.18, 0.12], [s * 0.42, y + 0.06, 0.12], [s * 0.26, y - 0.1, 0.12], [0, y, 0.1]], 22), 0.055, rib, { n: 12, ...o, tag: 'loop' }); tube(m, smooth([[0, y, 0.1], [s * 0.12, y - 0.24, 0.12], [s * 0.26, y - 0.42, 0.1]], 12), (u) => 0.05 + 0.02 * u, rib, { n: 12, ...o, tag: 'loop' }); } oval(m, [0, y, 0.13], [0.1, 0.09, 0.07], rib, { n: 20, rows: 12, over: ['stick', 'sweet', 'loop'] }); });
  return m;
}

export const views = {
  topics: ['lollipop', 'lollipops'],
  whole: { says: 'A lollipop is candy on a stick.' },
  parts: {
    says: 'Hold the stick and lick the candy.',
    shows: [
      { name: 'Candy', hue: 'pink', of: ['sweet'], tells: 'It is hard sugar that melts slowly.', at: [-0.04, 1.05, 0.11] },
      { name: 'Bow', hue: 'amber', of: ['bow'], tells: 'It is only there to look nice.', at: [0.02, -0.24, 0.11] },
      { name: 'Stick', hue: 'cyan', of: ['stick'], tells: 'It keeps your hands clean.', at: [-0.02, -1.67, 0.12] },
    ],
  },
};
