/** A sunflower. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 2.4, 11], to: [0.05, 1.72, 0], fov: 22, size: 900 };
const green = { color: '#3a7a20', gloss: 0.2 }, petal = [{ color: '#e0a004', gloss: 0.25 }, { color: '#c98503', gloss: 0.2 }], seeds = [paint('#2e190b', 0.2), paint('#4a2a10', 0.2), paint('#6a4015', 0.15)];

export function build(t = 0) {
  const m = new Model(), sway = 2.4 * Math.sin(2 * Math.PI * t), T = 2.55;
  m.move(at(0, 0, 0, sway), () => {
    const leaf = (s, y, l, o) => mesh(m, Array.from({ length: 17 }, (_, i) => { const u = i / 16, b = 0.34 * Math.sin(Math.PI * u ** 0.7) ** 0.9, x = s * (0.05 + l * u), h = y + 0.34 * Math.sin(u * 2.7); return [-1, -0.5, 0, 0.5, 1].map(v => [x, h + 0.07 * v * v + v * b * 0.35, 0.05 + v * b * 0.95]); }), { mat: green, ring: false, ...o });
    m.part('stem', () => tube(m, smooth([[0, 0, 0], [0.05, 1.1, 0], [0.02, 2.1, -0.02], [0, T, -0.12]], 16), (u) => 0.085 - 0.02 * u, green, { n: 14, tag: 'stem' }));
    m.part('leaves', () => { leaf(-1, 0.75, 0.98, { over: 'stem' }); leaf(1, 1.12, 0.92, { over: 'stem' }); });
    m.move(at(0, T, 0).multiply(turnX(-8)), () => {
      const ring = (n, l, w, z, off, mat, o) => { for (let i = 0; i < n; i++) m.move(at(0, 0, 0, (i / n) * 360 + off), () => mesh(m, Array.from({ length: 9 }, (_, p) => { const u = p / 8, b = w * Math.sin(Math.PI * (0.16 + 0.82 * u)) ** 0.8; return [-1, 0, 1].map(v => [0.42 + l * u, v * b, z + 0.12 * Math.sin(u * 2.4) - 0.05 * (1 - v * v) + 0.02 * Math.sin(i * 5)]); }), { mat, ring: false, ...o })); };
      m.part('petals', () => { ring(17, 0.66, 0.135, -0.06, 10, petal[1], { over: 'stem', tag: 'back' }); ring(17, 0.58, 0.125, 0.0, 0, petal[0], { over: ['stem', 'back'], tag: 'front' }); });
      m.part('middle', () => {
        m.move(turnX(90), () => turned(m, smooth([[0.001, -0.05], [0.5, -0.05], [0.55, 0.02], [0.5, 0.1], [0.3, 0.14], [0.001, 0.15]], 16), { n: 40, mat: seeds[1], over: ['stem', 'back', 'front'], tag: 'disc' }));
        // Seeds sit in the spirals a real sunflower has: each one turned 137.5 degrees from the last.
        const sets = seeds.map(() => []), n = m.dir([0, 0, 1]);
        for (let i = 0; i < 190; i++) { const r = 0.5 * Math.sqrt((i + 0.5) / 190), a = i * 2.39996, c = [r * Math.cos(a), r * Math.sin(a), 0.165 - 0.22 * r * r]; sets[r > 0.36 ? 2 - (i % 2) * 2 : i % 2].push({ kind: 'cap', holes: [], n, p: [[0.03, 0], [0, 0.017], [-0.03, 0], [0, -0.017]].map(([e, f]) => m.point([c[0] + e * Math.cos(a) - f * Math.sin(a), c[1] + e * Math.sin(a) + f * Math.cos(a), c[2]])) }); }
        sets.forEach((faces, k) => faces.length && m.keep({ faces, mat: [seeds[0], seeds[2], paint('#a8690f', 0.1)][k], over: 'disc', noShadow: true }));
      });
    });
  });
  return m;
}
export const motion = { seconds: 3.6, frames: 16, build, slip: 4 };
export { views } from './views.mjs';
