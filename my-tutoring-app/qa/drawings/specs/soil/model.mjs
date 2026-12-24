/** A block cut out of the ground, with its layers. Metres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, tube } from '../../kit/shapes.mjs';
import { dice, lump, ROCK } from '../../kit/parts.mjs';

export const view = { from: [-3.4, 3.2, 9], to: [0, 0.05, 0], fov: 25, size: 900 };
const W = 1.35, D = 0.85, BED = [[-1.35, -0.95, '#6d7480', 'bedrock'], [-0.95, -0.45, '#a27a4c', 'broken rock'], [-0.45, 0.2, '#8a5a30', 'subsoil'], [0.2, 0.85, '#4a2f1c', 'topsoil'], [0.85, 0.98, '#4f8a34', 'turf']];
const wave = (y, x, z) => (y < -1.3 || y > 0.95 ? y : y + 0.05 * Math.sin(x * 2.4 + y * 9) + 0.03 * Math.sin(x * 5.1 + z * 3 + y * 4));

export function build() {
  const m = new Model(), under = [], rnd = dice(41), front = (x, y) => [x, wave(y, x, D), D];
  for (const [y0, y1, color, name] of BED) {
    const row = (y) => [...Array.from({ length: 25 }, (_, i) => [-W + (i / 24) * 2 * W, D]), ...Array.from({ length: 13 }, (_, i) => [W, D - ((i + 1) / 14) * 2 * D]), ...Array.from({ length: 25 }, (_, i) => [W - (i / 24) * 2 * W, -D]), ...Array.from({ length: 13 }, (_, i) => [-W, -D + ((i + 1) / 14) * 2 * D])].map(([x, z]) => [x, wave(y, x, z), z]);
    m.part(name, () => { const top = row(y1), mid = [0, (top[0][1] + top[30][1]) / 2, 0]; mesh(m, [row(y0), top], { mat: paint(color, name === 'bedrock' ? 0.15 : 0.03), over: [...under], tag: name }); mesh(m, [top, top.map(([x, y, z]) => [x * 0.5, y, z * 0.5]), top.map(() => [mid[0], y1, mid[2]])], { mat: paint(color, 0.05), over: [...under, name], tag: name }); });
    under.push(name);
  }
  const put = (x, y, r, i, mats, part) => m.part(part, () => lump(m, [x, y, D - r * 0.25], r, i, mats, i * 41, { over: [...under], noShadow: true, tag: 'stone' }));
  for (let i = 0; i < 17; i++) put(-W + 0.14 + (i % 9) * 0.3 + 0.08 * rnd(), i < 9 ? -0.8 : -0.58, 0.1 + 0.05 * rnd(), i, ROCK, 'broken rock');
  for (let i = 0; i < 7; i++) put(-W + 0.2 + i * 0.38 + 0.1 * rnd(), -0.3 + 0.36 * rnd(), 0.04 + 0.03 * rnd(), i, ROCK, 'subsoil');
  m.part('bedrock', () => { for (const p of [[[-1.35, -1.15], [-0.6, -1.12], [0.2, -1.17], [1.35, -1.13]], [[-0.7, -1.12], [-0.62, -0.96]], [[0.5, -1.16], [0.56, -0.97]], [[-0.1, -1.34], [-0.05, -1.16]], [[0.95, -1.34], [0.9, -1.15]]]) m.hose({ pts: p.map(([x, y]) => [x, y, D + 0.005]), r: 0.012, mat: paint('#4a505a'), over: [...under], noShadow: true }); });
  m.part('worm', () => { tube(m, smooth([front(-0.95, 0.5), front(-0.8, 0.62), front(-0.62, 0.5), front(-0.45, 0.42), front(-0.3, 0.52)], 34).map(([x, y]) => [x, y, D + 0.02]), (u) => 0.045 * Math.min(1, 0.4 + 4 * Math.min(u, 1 - u)) * (1 + 0.06 * Math.sin(u * 110)), paint('#d98a8f', 0.4), { n: 14, over: [...under, 'stone'], noShadow: true }); });
  m.part('grass', () => { for (let i = 0; i < 120; i++) { const x = -W + 0.05 + rnd() * (2 * W - 0.1), z = i < 46 ? D - 0.03 : -D + 0.05 + rnd() * (2 * D - 0.1), h = 0.13 + 0.13 * rnd(), l = 0.08 * (rnd() - 0.5); mesh(m, [[0.02, 0], [0.016, 0.5], [0.002, 1]].map(([w, k]) => [[x - w + l * k * k, 0.93 + h * k, z], [x + w + l * k * k, 0.93 + h * k, z]]), { mat: paint(i % 2 ? '#5c9c3a' : '#477f2e', 0.05), ring: false, over: [...under], noShadow: true }); } });
  m.part('roots', () => { for (const x of [0.25, 0.62, 0.98]) for (const [dx, d] of [[-0.1, 0.4], [0.02, 0.62], [0.12, 0.36]]) m.hose({ pts: smooth([[x, 0.92, D + 0.012], [x + dx * 0.4, 0.92 - d * 0.5, D + 0.012], [x + dx, 0.92 - d, D + 0.012]], 8), r: 0.012, mat: paint('#d8c49a', 0.1), over: [...under, 'stone'], noShadow: true }); });
  return m;
}

export const views = {
  topics: ['soil', 'layers of soil', 'soil layers', 'dirt', 'underground'],
  whole: { says: 'This is what the ground looks like when you cut it.' },
  parts: {
    says: 'Old leaves rot and make the dark top layer. Deep down it is all rock.',
    shows: [
      { name: 'Grass', hue: 'cyan', of: ['grass', 'turf', 'roots'], tells: 'It has roots that drink from the soil.', at: [-1.07, 0.66, 0.02] },
      { name: 'Topsoil', hue: 'amber', of: ['topsoil'], tells: 'It is dark and full of plant food.', at: [-0.95, 0.12, -0.17] },
      { name: 'Earthworm', hue: 'pink', of: ['worm'], tells: 'It makes tunnels that let in air.', at: [-0.82, 0.57, 0.78] },
      { name: 'Subsoil', hue: 'orange', of: ['subsoil'], tells: 'It is hard and has small stones.', at: [-0.35, -0.22, 0.54] },
      { name: 'Broken rock', hue: 'purple', of: ['broken rock'], tells: 'It slowly crumbles into soil.', at: [0.02, -0.75, 0.77] },
      { name: 'Solid rock', hue: 'blue', of: ['bedrock'], tells: 'It goes down a very long way.', at: [-0.62, -1.35, 0.43] },
    ],
  },
};
