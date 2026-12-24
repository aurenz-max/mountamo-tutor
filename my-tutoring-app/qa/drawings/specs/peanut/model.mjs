/** A peanut in its shell, and one shell split open. Centimetres. */
import { Model, at, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 4.4, 7], to: [0, 0.3, 0], fov: 25, size: 900 };
const shell = linear('#b98543'), pale = linear('#d3a864'), nut = { color: '#9a4a22', gloss: 0.3 };
const R = (u) => 0.02 + 0.5 * Math.max(0, Math.sin(Math.PI * u)) ** 0.5 * (1 - 0.3 * Math.exp(-(((u - 0.5) / 0.13) ** 2))) * (u > 0.5 ? 1.04 : 0.94);

export function build() {
  const m = new Model(), L = 2.7, I = 58, N = 60, net = (a, u) => 0.022 * Math.sin(10 * a) + 0.018 * Math.sin(u * 62) * Math.cos(5 * a);
  const mat = { color: '#b98543', gloss: 0.08, skin: ([x, y, z]) => mix(shell, pale, 0.5 + 0.5 * Math.sin(x * 11 + z * 5) * Math.sin(z * 9)) };
  m.move(at(-0.15, 0.5, -0.65).multiply(turnY(14)), () => m.part('shell', () => mesh(m, Array.from({ length: I + 1 }, (_, i) => { const u = i / I; return Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, r = R(u) * (1 + net(a, u)); return [(u - 0.5) * L, r * Math.cos(a) + 0.05 * Math.sin(u * 5), r * Math.sin(a)]; }); }), { mat, tag: 'whole' })));
  // The open half lies like a boat with the two nuts in it.
  m.move(at(0.2, 0.46, 0.85).multiply(turnY(-8)).multiply(turnX(14)), () => {
    const half = (k, o) => mesh(m, Array.from({ length: I + 1 }, (_, i) => { const u = i / I; return Array.from({ length: 31 }, (_, j) => { const a = Math.PI + (j / 30) * Math.PI, r = R(u) * k * (1 + (k === 1 ? net(a, u) : 0)); return [(u - 0.5) * L * (0.94 + 0.06 * k), r * Math.sin(a), r * Math.cos(a)]; }); }), { ring: false, ...o });
    m.part('half', () => { half(1, { mat, over: 'whole', tag: 'half' }); half(0.9, { mat: paint('#d9bd8a', 0.05), over: ['whole', 'half'], tag: 'inside' });
      mesh(m, [0.9, 1].map(k => [...Array.from({ length: I + 1 }, (_, i) => [((i / I) - 0.5) * L * (0.94 + 0.06 * k), 0.004, R(i / I) * k]), ...Array.from({ length: I + 1 }, (_, i) => [(0.5 - i / I) * L * (0.94 + 0.06 * k), 0.004, -R(1 - i / I) * k])]), { mat: paint('#c99a55', 0.05), both: true, over: ['half', 'inside', 'nut'] }); });
    m.part('nuts', () => { for (const s of [-1, 1]) oval(m, [s * 0.62, -0.05, 0], [0.5, 0.33, 0.34], nut, { n: 32, rows: 16, over: ['half', 'inside', 'whole'], tag: 'nut' }); });
  });
  return m;
}
export { views } from './views.mjs';
