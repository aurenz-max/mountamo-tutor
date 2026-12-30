/** A steel wash tub with suds and a wooden washboard leaning in it. Decimetres times two. */
import { turnX, rect, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.8, 3.4, 8.4], to: [0, 1.15, 0], fov: 25, size: 900 };
const steel = { color: '#a9b2bf', metal: 0.7, gloss: 0.55 }, dark = { color: '#5a636f', metal: 0.5, gloss: 0.3 }, wood = paint('#b07a42', 0.2), foam = paint('#e9f1f8', 0.35);

export function build() {
  const m = new Laid(), rnd = dice(5), N = 80, ring = (r, y) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 6.2832; return [r * Math.cos(a), y, r * 0.86 * Math.sin(a)]; });
  m.part('tub', () => mesh(m, [[1.1, 0.1], [1.34, 0.6], [1.6, 1.18]].map(q => ring(...q)), { mat: dark, flip: true }));
  m.part('water', () => mesh(m, [0.001, 0.8, 1.46].map(r => ring(r, 0.92)), { mat: { color: '#4d9fd6', gloss: 0.9 }, both: true, noShadow: true }));
  m.part('board', () => m.move(turnX(-17).setPosition(0.05, 0.5, 0.05), () => {
    for (const s of [-1, 1]) m.box({ x: [s * 0.72 - 0.09, s * 0.72 + 0.09], y: [0, 2.35], z: [-0.09, 0.09], bevel: 0.025, mat: wood });
    m.box({ x: [-0.63, 0.63], y: [1.86, 2.28], z: [-0.07, 0.07], bevel: 0.02, mat: wood }); m.box({ x: [-0.63, 0.63], y: [0.1, 1.86], z: [-0.05, 0.0], mat: dark });
    for (let i = 0; i < 13; i++) m.rod([-0.63, 0.42 + i * 0.115, 0.01], [0.63, 0.42 + i * 0.115, 0.01], 0.048, steel);
  }));
  m.part('suds', () => { for (let i = 0; i < 46; i++) { const a = rnd() * 6.283, q = 0.55 + 0.9 * rnd(), x = q * Math.cos(a), z = Math.abs(q * 0.82 * Math.sin(a)) * (Math.sin(a) > 0 ? 1 : -0.4) + 0.25, s = 0.1 + 0.13 * rnd(); if ((x / 1.42) ** 2 + (z / 1.22) ** 2 > 1) continue; oval(m, [x, 0.95 + s * 0.4, z], [s, s, s], foam, { n: 16, rows: 8, noShadow: true }); } });
  m.part('tub', () => { mesh(m, [[1.2, 0], [1.26, 0.03], [1.34, 0.34], [1.38, 0.36], [1.38, 0.42], [1.36, 0.44], [1.5, 0.86], [1.545, 0.88], [1.545, 0.94], [1.53, 0.96], [1.62, 1.18]].map(q => ring(...q)).map(r => r), { mat: steel }); });
  m.part('rim', () => tube(m, ring(1.63, 1.19).filter(p => p[2] > -0.02).sort((p, q) => q[0] - p[0]), 0.055, steel, { n: 12, up: [0, 1, 0] }));
  m.part('handles', () => { for (const s of [-1, 1]) tube(m, [[s * 1.6, 1.02, 0.36], [s * 1.86, 1.0, 0.3], [s * 1.9, 0.98, 0.1], [s * 1.88, 0.98, -0.12], [s * 1.62, 1.02, -0.2]], 0.045, steel, { n: 12, up: [0, 1, 0] }); });
  return m;
}
