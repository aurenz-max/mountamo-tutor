/** A striped wool sock, standing as if a foot were in it. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-2.2, 3.6, 7], to: [-0.08, 0.95, 0], fov: 21, size: 1000 };

export function build() {
  const m = new Model(), N = 56;
  // Rings along the leg, round the heel and out to the toe: middle, direction angle, half height across, half width.
  const path = smooth([[0.62, 1.98, 90, 0.4, 0.37], [0.62, 1.7, 90, 0.4, 0.36], [0.6, 1.3, 92, 0.37, 0.33], [0.55, 0.92, 98, 0.37, 0.32], [0.45, 0.62, 128, 0.46, 0.34], [0.22, 0.46, 158, 0.44, 0.35], [-0.1, 0.37, 172, 0.36, 0.35], [-0.5, 0.32, 178, 0.31, 0.37], [-0.86, 0.29, 180, 0.27, 0.36], [-1.12, 0.26, 182, 0.21, 0.29], [-1.25, 0.24, 183, 0.11, 0.16], [-1.29, 0.235, 183, 0.001, 0.001]], 84);
  const rings = path.map(([x, y, deg, h, w]) => { const a = (deg * Math.PI) / 180, nx = Math.sin(a), ny = Math.cos(a); return Array.from({ length: N }, (_, j) => { const q = (j / N) * 2 * Math.PI, u = Math.cos(q) * h, k = 1 + 0.012 * Math.sin(q * 28); return [x + nx * u * k, Math.max(0.0, y + ny * u * k), Math.sin(q) * w * k]; }); });
  m.part('inside', () => mesh(m, [[0.36, 1.7], [0.355, 1.97]].map(([r, y]) => Array.from({ length: N }, (_, j) => { const q = (j / N) * 2 * Math.PI; return [0.62 + r * Math.cos(q), y, r * 0.93 * Math.sin(q)]; })), { mat: { color: '#5e0c16', gloss: 0.05 }, flip: true, tag: 'inside' }));
  // Knitted in bands from the top: a ribbed cuff, stripes, a red heel, stripes, a red toe. Each is a skin of its own, so its edge is sharp.
  const wool = (c) => ({ color: c, gloss: 0.08, skin: (p) => mix(linear(c), [0, 0, 0], 0.07 + 0.07 * Math.sin(p[1] * 75) * Math.sin(p[0] * 75 + p[2] * 20)) });
  const red = '#b8142a', blue = '#1458b0', white = '#dfe4ea', cuts = [[0, red], [10, blue], [14, white], [18, blue], [22, white], [26, blue], [29, red], [41, blue], [45, white], [49, blue], [53, white], [57, blue], [61, red], [84]];
  m.part('sock', () => cuts.slice(0, -1).forEach(([from, c], i) => mesh(m, rings.slice(from, cuts[i + 1][0] + 1), { mat: wool(c), over: i ? `band${i - 1}` : 'inside', tag: `band${i}` })));
  return m;
}

export const views = {
  topics: ['a sock', 'socks'],
  whole: { says: 'A sock keeps your foot warm in your shoe.' },
  parts: {
    says: 'The cuff is stretchy, so the sock stays up. The heel bends to fit your foot.',
    shows: [
      { name: 'Cuff', hue: 'purple', of: [(s) => s.tag === 'band0'], tells: 'It is stretchy and stays up.', at: [0.64, 1.7, 0.05] },
      { name: 'Heel', hue: 'pink', of: [(s) => s.tag === 'band6'], tells: 'It bends to fit your heel.', at: [0.44, 0.38, 0.09] },
      { name: 'Toe', hue: 'cyan', of: [(s) => s.tag === 'band12'], tells: 'It covers your toes.', at: [-1.05, 0.28, 0.02] },
      { name: 'Foot and leg', hue: 'amber', of: ['sock'], tells: 'They are soft and warm.', at: [0.55, 0.99, 0.03] },
    ],
  },
};
