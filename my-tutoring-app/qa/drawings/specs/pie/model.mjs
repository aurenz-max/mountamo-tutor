/** A cherry pie with a woven crust. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, oval, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-0.9, 4.6, 6.8], to: [0, 0.32, 0.05], fov: 24, size: 850 };
const bake = (p) => mix(linear('#dca650'), linear('#a8641c'), 0.35 + 0.35 * Math.sin(p[0] * 9 + p[2] * 5) * Math.sin(p[2] * 8) + (p[1] - 0.55) * 1.2), crust = { color: '#c98a38', gloss: 0.25, skin: bake }, tin = paint('#9aa5b2', 0.75), fill = { color: '#8a0c18', gloss: 0.8 };

export function build() {
  const m = new Model(), R = 1.36, top = (x, z) => 0.56 + 0.1 * (1 - Math.min(1, Math.hypot(x, z) / R) ** 2);
  m.part('tin', () => turned(m, [[0.001, 0], [1.08, 0], [1.12, 0.03], [1.42, 0.46], [1.54, 0.48], [1.54, 0.51], [1.4, 0.51]], { n: 84, mat: tin, tag: 'tin' }));
  m.part('filling', () => { turned(m, Array.from({ length: 10 }, (_, i) => { const r = R * (1 - i / 9); return [r + 1e-3, top(r, 0) - 0.05]; }), { n: 64, mat: fill, over: 'tin', tag: 'fill' }); const rnd = dice(17); for (let i = 0; i < 46; i++) { const r = 1.18 * Math.sqrt((i + 0.5) / 46), a = i * 2.39996, x = r * Math.cos(a), z = r * Math.sin(a), q = 0.1 + 0.03 * rnd(); oval(m, [x, top(x, z) - 0.06, z], [q, q * 0.8, q], { color: i % 3 ? '#a80f1c' : '#8c0a16', gloss: 0.9 }, { n: 14, rows: 8, over: ['fill', 'tin'], tag: 'fruit' }); } });
  // Strips go over and under each other. The parts that dip are painted first.
  const S = [-0.92, -0.46, 0, 0.46, 0.92], piece = (along, k, c, high) => { const L = Math.sqrt(R * R - k * k), a = Math.max(-L, c - 0.25), b = Math.min(L, c + 0.25); if (b - a < 0.05) return; const N = 10; mesh(m, Array.from({ length: N + 1 }, (_, i) => { const t = a + ((b - a) * i) / N, lift = (high ? 1 : 0) * 0.055 * Math.cos(((t - c) / 0.25) * (Math.PI / 2)) ** 0.7; return Array.from({ length: 12 }, (_, j) => { const w = (j / 12) * 2 * Math.PI, d = 0.135 * Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** 0.6, h = 0.035 * Math.sign(Math.sin(w)) * Math.abs(Math.sin(w)) ** 0.7, x = along ? t : k + d, z = along ? k + d : t; return [x, top(x, z) + 0.03 + lift + h, z]; }); }), { mat: crust, over: ['fruit', 'fill', 'tin', ...(high ? ['low'] : [])], tag: high ? 'high' : 'low' }); };
  m.part('lattice', () => { for (const high of [false, true]) S.forEach((k, i) => [-1.38, ...S, 1.38].forEach((c, j) => { const across = (i + j) % 2 === 0; if (across === high) piece(true, k, c, high); if (across !== high) piece(false, k, c, high); })); });
  m.part('edge', () => tube(m, Array.from({ length: 120 }, (_, i) => { const a = (i / 120) * 2 * Math.PI, r = 1.4 + 0.03 * Math.sin(a * 24); return [r * Math.cos(a), 0.58, r * Math.sin(a)]; }), (u) => 0.13 + 0.03 * Math.sin(u * 2 * Math.PI * 24), crust, { n: 16, loop: true, up: [0, 1, 0], over: ['tin', 'fill', 'fruit', 'low', 'high'] }));
  return m;
}

export const views = {
  topics: ['cherry pie', 'fruit pie', 'bake a pie', 'baking a pie', 'a pie', 'pies'],
  whole: { says: 'A pie is fruit baked in a crust.' },
  parts: {
    says: 'Strips of dough go over and under each other. The fruit filling shows through.',
    shows: [
      { name: 'Woven top', hue: 'amber', of: ['lattice'], tells: 'It lets the steam out.', at: [-0.42, 0.21, 0.22] },
      { name: 'Filling', hue: 'pink', of: ['filling'], tells: 'It is sweet cooked cherries.', at: [-0.08, 0.04, 0.33] },
      { name: 'Crust', hue: 'orange', of: ['edge'], tells: 'It is dough that turns crisp.', at: [0.09, -0.14, 0.47] },
      { name: 'Pie tin', hue: 'blue', of: ['tin'], tells: 'It holds the pie in the oven.', at: [-0.15, -0.4, 0.42] },
    ],
  },
};
