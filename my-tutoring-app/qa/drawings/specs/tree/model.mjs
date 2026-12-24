/** A broad tree in full leaf. Metres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { add, cross, unit } from '../../kit/solids.mjs';

export const view = { from: [-3, 4.5, 15], to: [0, 2.75, 0], fov: 25, size: 1000 };
const bark = linear('#5d3f24'), pale = linear('#7d5a37'), GREEN = ['#3f7a1e', '#4d8a24', '#356b1a', '#5d9a2c'].map(c => paint(c, 0.12));
const BLOBS = [[0, 4.1, -0.7, 1.35], [-1.15, 3.5, -0.3, 1.05], [1.2, 3.55, -0.3, 1.05], [-0.6, 4.6, 0, 1.0], [0.7, 4.55, 0, 1.0], [-1.45, 2.95, 0.35, 0.78], [1.5, 2.95, 0.3, 0.8], [0, 3.6, 0.6, 1.2], [-0.75, 2.95, 0.85, 0.72], [0.8, 2.95, 0.85, 0.74]];

export function build() {
  const m = new Model(), rnd = dice(11);
  m.part('trunk', () => {
    const wood = { color: '#5d3f24', gloss: 0.06, skin: ([x, y]) => mix(bark, pale, 0.5 + 0.5 * Math.sin(x * 34 + Math.sin(y * 5) * 1.5)) };
    turned(m, smooth([[0.62, 0], [0.42, 0.18], [0.31, 0.6], [0.28, 1.4], [0.3, 2.2], [0.24, 3]], 26), { k: (a, y) => 1 + (0.16 * Math.max(0, 0.6 - y) + 0.02) * Math.sin(5 * a), mat: wood, tag: 'trunk' });
    for (const s of [-1, 1]) tube(m, smooth([[s * 0.1, 1.55, 0.05], [s * 0.45, 2.1, 0.1], [s * 1.0, 2.8, 0.2]], 10), (t) => 0.15 - 0.06 * t, wood, { over: 'trunk', tag: 'bough' });
  });
  m.part('leaves', () => BLOBS.forEach(([x, y, z, r], i) => {
    const tag = `clump${i}`, before = ['trunk', 'bough', ...Array.from({ length: i }, (_, q) => [`clump${q}`, `leaf${q}`]).flat()];
    oval(m, [x, y, z], [r, r * 0.86, r * 0.9], paint('#2c5c14', 0.05), { n: 36, rows: 16, tag, over: before, shape: (p) => { const k = 1 + 0.05 * Math.sin(p[0] * 7 + i) * Math.sin(p[1] * 8); return [x + (p[0] - x) * k, y + (p[1] - y) * k, z + (p[2] - z) * k]; } });
    // Single leaves stand out from the clump, each turned its own way, so each takes the light differently.
    const sets = GREEN.map(() => []), count = Math.round(95 * r * r);
    for (let q = 0; q < count; q++) {
      const v = 1 - (2 * (q + 0.5)) / count, s = Math.sqrt(1 - v * v), a = q * 2.39996, d = [s * Math.cos(a), v, s * Math.sin(a)];
      if (d[2] < -0.35) continue;
      const n = unit([d[0] + rnd() * 0.9 - 0.45, d[1] + rnd() * 0.9 - 0.2, d[2] + rnd() * 0.9 - 0.45]), c = [x + d[0] * r * 1.03, y + d[1] * r * 0.89, z + d[2] * r * 0.94];
      const u = unit(cross(n, [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5])), w = cross(n, u), L = 0.17 + 0.07 * rnd();
      sets[Math.floor(rnd() * 4)].push({ kind: 'cap', holes: [], n, p: [[-1, 0], [-0.45, 0.42], [0.2, 0.42], [1, 0], [0.2, -0.42], [-0.45, -0.42]].map(([e, f]) => add(add(c, u, e * L), w, f * L)) });
    }
    sets.forEach((faces, k) => faces.length && m.keep({ faces, mat: GREEN[k], tag: `leaf${i}`, over: [tag, ...before], noShadow: true }));
  }));
  return m;
}
export { views } from './views.mjs';
