/** A rainbow that ends in two clouds. No scale. */
import { Model, at } from '../../kit/solids.mjs';
import { oval } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 1.6, 10], to: [0, 0.78, 0], fov: 26, size: 1000 }, ground = false;
const BANDS = ['#c81426', '#e0660c', '#e3b50c', '#2e9a3a', '#1577cc', '#4a3cb8', '#8a35b0'], cloud = { color: '#dfe6f0', gloss: 0.06 };

export function build() {
  const m = new Model(), n = 40;
  m.part('bands', () => BANDS.forEach((c, i) => {
    const R = 1.95 - i * 0.145, r = R - 0.145, arc = (q, back) => Array.from({ length: n + 1 }, (_, k) => { const a = ((back ? n - k : k) / n) * Math.PI; return [q * Math.cos(a), q * Math.sin(a)]; });
    m.ext({ pts: [...arc(R), ...arc(r, true)], from: -0.16, to: 0.16, bevel: 0.03, mat: { color: c, gloss: 0.55, glow: 0.08 }, tag: 'band' });
  }));
  m.part('clouds', () => { for (const s of [-1, 1]) [[0.5, 0.02, 0, 0.36], [-0.52, 0, 0, 0.33], [0.24, 0.24, 0.02, 0.4], [-0.2, 0.2, 0.04, 0.42], [0, -0.04, 0.22, 0.42]].forEach(([x, y, z, r], i) => oval(m, [s * 1.45 + x * s * -1, -0.05 + y, 0.3 + z], [r * 1.1, r, r], cloud, { n: 32, rows: 16, over: ['band', ...Array.from({ length: i }, (_, k) => `puff${s}${k}`)], tag: `puff${s}${i}` })); });
  return m;
}
