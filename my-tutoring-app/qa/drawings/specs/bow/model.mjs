/** A big red bow. Centimetres divided by three. */
import { Model } from '../../kit/solids.mjs';
import { mesh, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 1.6, 9], to: [0, -0.18, 0], fov: 22, size: 850 }, ground = false;
const red = { color: '#bf1420', gloss: 0.4 }, deep = { color: '#7d0a14', gloss: 0.2 };

export function build() {
  const m = new Model();
  // Two tails hang down, then come the loops, then the knot.
  m.part('tails', () => { for (const s of [-1, 1]) mesh(m, Array.from({ length: 25 }, (_, i) => { const u = i / 24; return Array.from({ length: 13 }, (_, j) => { const v = j / 6 - 1, w = 0.12 + 0.26 * u ** 0.7, notch = u === 1 ? 0.2 * (1 - Math.abs(v)) : 0; return [s * (0.05 + 0.95 * u ** 1.1) + v * w * 0.9, -0.08 - 1.35 * u + notch + s * v * w * 0.4, -0.08 + 0.12 * Math.sin(u * 5) + 0.05 * Math.cos(v * 4) * (1 - u)]; }); }), { mat: red, ring: false, tag: 'tail' }); });
  const loop = (s, a0, a1, mat, o) => mesh(m, Array.from({ length: 33 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / 32, c = (1 - Math.cos(a)) / 2, e = Math.sin(a); return Array.from({ length: 15 }, (_, j) => { const v = j / 7 - 1, w = 0.12 + 0.5 * Math.sin(Math.min(1, c * 1.15) * Math.PI / 2) ** 1.3, crease = 0.05 * Math.cos(v * 7) * (1 - c) ** 1.5; return [s * (0.06 + 1.45 * c), 0.12 * c + v * w, 0.36 * e * (0.4 + 0.6 * c) + crease * Math.sign(e || 1)]; }); }), { mat, ring: false, ...o });
  m.part('loops', () => { for (const s of [-1, 1]) { loop(s, Math.PI, 2 * Math.PI, deep, { over: 'tail', tag: 'behind' }); loop(s, 0, Math.PI, red, { over: ['tail', 'behind'], tag: 'loop' }); } });
  m.part('knot', () => cushion(m, { x: [-0.24, 0.24], y: [-0.27, 0.27], z: [-0.1, 0.3], sq: 3.2, edge: 3, mat: { color: '#cc1a28', gloss: 0.4 }, over: ['tail', 'behind', 'loop'], shape: ([x, y, z]) => [x * (1 + 0.25 * (y / 0.27) ** 2), y, z + 0.012 * Math.sin(x * 40)] }));
  return m;
}

export const views = {
  topics: ['hair bow', 'hair bows', 'tie a bow', 'tying a bow', 'ribbon bow'],
  whole: { says: 'A bow is a ribbon tied in loops.' },
  parts: {
    says: 'Pull a tail and the loop slips out. Then the bow comes undone.',
    shows: [
      { name: 'Loops', hue: 'pink', of: ['loops'], tells: 'They are folds of ribbon.', at: [-0.94, 0.03, -0.09] },
      { name: 'Knot', hue: 'purple', of: ['knot'], tells: 'It holds the loops together.', at: [0, -0.03, 0.11] },
      { name: 'Tails', hue: 'cyan', of: ['tails'], tells: 'They are the two loose ends.', at: [0.7, -1.04, 0.06] },
    ],
  },
};
