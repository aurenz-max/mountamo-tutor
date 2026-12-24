/** A red apple with a dimpled top, a woody stem and one leaf. Centimetres over ten. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-1.6, 2.6, 5.2], to: [0, 0.45, 0], fov: 18, size: 1000 };

export function build() {
  const m = new Model(), line = [];
  // The outline of a cut apple: broad shoulders, narrower base, a deep dimple at the stem.
  const key = [[0.1, 0.03], [0.2, 0.0], [0.3, 0.03], [0.4, 0.13], [0.475, 0.28], [0.51, 0.46], [0.5, 0.62], [0.44, 0.76], [0.34, 0.84], [0.22, 0.855], [0.12, 0.81], [0.05, 0.74], [0.0, 0.71]];
  const at = (t) => { const i = Math.min(key.length - 2, Math.floor(t)), u = t - i, p = [key[i - 1] ?? key[i], key[i], key[i + 1], key[i + 2] ?? key[i + 1]]; return [0, 1].map(k => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * u + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * u * u + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * u ** 3)); };
  for (let i = 0; i <= 30; i++) line.push(at((i / 30) * (key.length - 1)).map((v, k) => (k ? v : Math.max(0, v))));
  const red = [0.42, 0.012, 0.018], gold = [0.62, 0.3, 0.05];
  m.part('apple', () => m.lathe({ line, n: 64, mat: { color: '#b0121b', gloss: 0.72, skin: (p) => {
    const a = Math.atan2(p[2], p[0]), streak = 0.5 + 0.5 * Math.sin(a * 23 + Math.sin(a * 7) * 2), k = Math.max(0, Math.min(1, (p[1] - 0.68) * 3.6)) * (0.2 + 0.55 * streak) + 0.05 * streak * p[1] + 0.3 * Math.exp(-((a - 1.0) ** 2) * 3);
    return red.map((c, i) => c + (gold[i] - c) * Math.min(0.85, k));
  } } }));
  m.part('stem', () => m.hose({ pts: [[0, 0.7, 0], [0.01, 0.84, 0], [0.04, 0.96, 0], [0.1, 1.06, 0]], r: 0.022, mat: paint('#5b3a1e', 0.2) }));
  return m;
}
export { views } from './views.mjs';
