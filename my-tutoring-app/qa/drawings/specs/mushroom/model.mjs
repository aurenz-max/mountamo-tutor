/** A brown mushroom. Centimetres divided by three. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix, smooth, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.0, 0.7, 8.5], to: [0, 1.12, 0], fov: 23, size: 850 };
const brown = { color: '#8a5224', gloss: 0.3, skin: ([x, y, z]) => mix(linear('#b98148'), linear('#7c451b'), (y - 1.2) * 1.1 + 0.08 * Math.sin(x * 7 + z * 5)) }, cream = { color: '#d9cdb2', gloss: 0.12 }, green = ['#2f7a1c', '#3f8f26', '#256616'].map(c => paint(c, 0.15));

export function build() {
  const m = new Model(), R = 1.26, H = 0.86, Y = 1.24;
  const top = (a, v) => [R * Math.sin(v) * Math.cos(a), Y + H * Math.cos(v) - 0.14 * Math.sin(v) ** 6, R * Math.sin(v) * Math.sin(a)];
  m.part('stalk', () => turned(m, smooth([[0.001, 0], [0.36, 0], [0.42, 0.1], [0.36, 0.36], [0.29, 0.8], [0.3, 1.2]], 26), { n: 48, mat: cream, tag: 'stalk' }));
  m.part('gills', () => turned(m, [[0.24, 1.16], [0.7, 1.05], [1.24, 1.08]], { n: 120, k: (a) => 1, mat: { color: '#cdbb98', gloss: 0.05, skin: ([x, , z]) => mix(linear('#b9a47c'), linear('#e0d2b2'), 0.5 + 0.5 * Math.sin(Math.atan2(z, x) * 60)) }, flip: true, both: true, over: [], tag: 'gills' }));
  m.solids.find(s => s.tag === 'stalk').over = ['gills'];
  m.part('ring', () => turned(m, [[0.3, 0.86], [0.4, 0.8], [0.5, 0.68], [0.46, 0.68], [0.3, 0.8]], { n: 60, k: (a, y) => 1 + (y < 0.75 ? 0.07 * Math.sin(a * 9) : 0), mat: cream, over: ['stalk', 'gills'], tag: 'ring' }));
  m.part('cap', () => turned(m, Array.from({ length: 34 }, (_, i) => { const v = (i / 33) * (Math.PI / 2 + 0.12), p = top(0, v); return [p[0], p[1]]; }).reverse(), { n: 84, mat: brown, over: ['stalk', 'gills', 'ring'], tag: 'cap' }));
  m.part('grass', () => { const rnd = dice(5); green.forEach((g, k) => { const faces = []; for (let i = 0; i < 26; i++) { const a = rnd() * 2 * Math.PI, r = 0.42 + rnd() * 0.45, x = r * Math.cos(a) * 1.3, z = r * Math.sin(a) * 0.8 + 0.2, h = 0.2 + rnd() * 0.32, b = (rnd() - 0.5) * 0.3, w = 0.035; if (z < 0.25 && Math.abs(x) < 0.5) continue; faces.push({ kind: 'cap', holes: [], n: m.dir([0, 0.5, 0.86]), p: [[x - w, 0, z], [x + w, 0, z], [x + w * 0.6 + b * 0.5, h * 0.6, z], [x + b, h, z], [x - w * 0.6 + b * 0.5, h * 0.6, z]] }); } m.keep({ faces, mat: g, over: ['stalk', ...(k ? [`g${k - 1}`] : [])], tag: `g${k}`, noShadow: true }); }); });
  return m;
}
export { views } from './views.mjs';
