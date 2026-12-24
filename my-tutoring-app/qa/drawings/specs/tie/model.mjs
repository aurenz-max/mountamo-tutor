/** A striped tie. Decimetres divided by two. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 0.8, 10], to: [0, 0.05, 0], fov: 25, size: 700 }, ground = false;
const cloth = (color) => ({ color, gloss: 0.3 });
const blue = cloth('#174a94'), red = cloth('#b81a26'), white = cloth('#dde1e8');
const shirt = paint('#d3d9e2', 0.08), lining = paint('#aeb8c6', 0.05);
const TOP = 1.2, LONG = 3.25;
const halfWidth = (y) => { const k = (TOP - y) / LONG; return k < 0 || k > 1 ? 0 : k > 0.87 ? 0.46 * (1 - (k - 0.87) / 0.13) + 0.002 : 0.15 + 0.31 * (k / 0.87) ** 0.9; };
const front = (x, y) => 0.05 + 0.07 * (1 - (x / Math.max(halfWidth(y), 0.01)) ** 2) + 0.015 * Math.sin(((TOP - y) / LONG) * 6);
const knotWidth = (y) => (y > 1.52 || y < 1.1 ? 0 : 0.3 - 0.13 * ((1.52 - y) / 0.42));
const knotFront = (x, y) => { const u = (1.52 - y) / 0.42, c = Math.min(1, Math.abs(x) / Math.max(knotWidth(y), 0.01)) ** (1 / 0.7); return 0.1 + (0.13 * Math.sin(Math.PI * (0.18 + 0.64 * u)) + 0.02) * Math.sqrt(1 - c * c); };

/** One slanted stripe, cut exactly at the edges of the cloth. */
function stripe(m, from, to, slope, width, z, mat, over, tag) {
  const rows = [];
  for (let i = 0; i <= 5; i++) {
    const c = from + ((to - from) * i) / 5, inside = [];
    for (let x = -0.5; x <= 0.5; x += 0.002) if (Math.abs(x) <= width(c - slope * x)) inside.push(x);
    if (inside.length < 3) continue;
    const a = inside[0], b = inside.at(-1);
    rows.push(Array.from({ length: 21 }, (_, j) => { const x = a + ((b - a) * j) / 20, y = c - slope * x; return [x, y, z(x, y) + 0.004]; }));
  }
  if (rows.length > 1) mesh(m, rows, { mat, ring: false, both: true, over, tag });
}

export function build() {
  const m = new Model();
  const sheet = (rows, w, z, o) => mesh(m, rows.map(([y, k]) => Array.from({ length: 25 }, (_, j) => { const u = j / 12 - 1; return [u * w(k, y), y, z(u * w(k, y), y)]; })), { mat: blue, ring: false, ...o });
  const down = (y0, y1, n) => Array.from({ length: n }, (_, i) => [y0 + ((y1 - y0) * i) / (n - 1), i / (n - 1)]);
  // The shirt collar stands up behind the knot and folds over on both sides of it.
  m.part('collar', () => {
    mesh(m, Array.from({ length: 7 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const a = (j / 40) * 2 * Math.PI, r = 0.8 + 0.03 * (1 - i / 6); return [r * Math.cos(a), 1.62 + 0.42 * (i / 6) + 0.12 * (1 - Math.sin(a)) * (i / 6), r * 0.62 * Math.sin(a) - 0.42]; })), { mat: lining, both: true, tag: 'band' });
    for (const s of [-1, 1]) mesh(m, Array.from({ length: 13 }, (_, i) => { const v = i / 12; return Array.from({ length: 25 }, (_, j) => { const u = j / 24, x = 0.06 + 0.78 * u, top = 1.6 + 0.5 * u ** 1.3, low = 1.44 - 0.62 * Math.sin(Math.min(1, u / 0.62) * Math.PI / 2) + 0.75 * Math.max(0, u - 0.62); return [s * (x + 0.06 * v), top + (low - top) * v, 0.13 - 0.5 * u ** 2.4 + 0.07 * Math.sin(Math.PI * v)]; }); }), { mat: shirt, ring: false, both: true, over: ['band', 'thin', 'wide', 'red', 'white'], tag: 'flap' });
  });
  m.part('thin', () => m.move(at(0.12, 0, -0.06, 4), () => sheet(down(TOP, -1.45, 30), (k) => (k > 0.93 ? 0.24 * (1 - (k - 0.93) / 0.07) + 0.002 : 0.13 + 0.12 * k), () => 0, { over: 'band', tag: 'thin' })));
  m.part('wide', () => {
    sheet([...down(TOP, TOP - 0.87 * LONG, 40), ...down(TOP - 0.875 * LONG, TOP - LONG, 12)], (k, y) => halfWidth(y), front, { over: ['band', 'thin'], tag: 'wide' });
    for (let c = 1.45; c > -2.6; c -= 0.62) { stripe(m, c, c - 0.13, 0.9, halfWidth, front, red, ['thin', 'wide'], 'red'); stripe(m, c - 0.13, c - 0.175, 0.9, halfWidth, front, white, ['thin', 'wide', 'red'], 'white'); }
  });
  m.part('knot', () => {
    const under = ['band', 'flap', 'thin', 'wide', 'red', 'white'];
    mesh(m, Array.from({ length: 16 }, (_, i) => { const u = i / 15, w = 0.3 - 0.13 * u, d = 0.13 * Math.sin(Math.PI * (0.18 + 0.64 * u)) + 0.02; return Array.from({ length: 40 }, (_, j) => { const a = (j / 40) * 2 * Math.PI; return [w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.7, 1.52 - 0.42 * u, 0.1 + d * Math.sin(a)]; }); }), { mat: blue, over: under, tag: 'knot' });
    stripe(m, 1.34, 1.21, -0.9, knotWidth, knotFront, red, [...under, 'knot'], 'knotRed');
    stripe(m, 1.21, 1.165, -0.9, knotWidth, knotFront, white, [...under, 'knot', 'knotRed'], 'knotWhite');
  });
  return m;
}

export const views = {
  topics: ['necktie', 'neckties', 'tie a tie', 'a tie'],
  whole: { says: 'A tie goes round your neck, under the collar.' },
  parts: {
    says: 'The wide end goes over and through. Then the knot slides up.',
    shows: [
      { name: 'Collar', hue: 'cyan', of: ['collar'], tells: 'It folds down over the tie.', at: [-0.49, 1.81, -0.19] },
      { name: 'Knot', hue: 'pink', of: ['knot'], tells: 'It holds the tie on.', at: [0.01, 1.31, 0.17] },
      { name: 'Wide end', hue: 'blue', of: ['wide'], tells: 'It hangs in front.', at: [-0.02, -1.44, 0.17] },
      { name: 'Thin end', hue: 'amber', of: ['thin'], tells: 'It hides behind the wide end.', at: [0.43, -1.22, 0.05] },
    ],
  },
};
