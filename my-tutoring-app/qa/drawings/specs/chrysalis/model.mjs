/** The chrysalis of the monarch butterfly hanging from a twig: smooth jade green with a gold and black band and gold dots. Centimetres, near enough. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned, linear, mix, oval } from '../../kit/shapes.mjs';

const BAND = 1.98, jade = linear('#6fc58a'), pale = linear('#9be0ad'), deep = linear('#3f9a68');
export const view = { from: [-2.2, 2.2, 12], to: [0, 1.62, 0], fov: 18.5, size: 1000 };
export const ground = false;
const radius = smooth([[0.02, 0], [0.24, 0.06], [0.42, 0.3], [0.56, 0.75], [0.62, 1.2], [0.7, 1.68], [0.72, 1.95], [0.62, 2.2], [0.36, 2.42], [0.13, 2.56], [0.07, 2.66]], 60);
const at = (y) => { let k = radius.findIndex((p) => p[1] >= y); k = Math.max(1, k); const [a, b] = [radius[k - 1], radius[k]]; return a[0] + ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1] || 1); };
export function build() {
  const m = new Model(), wood = { color: '#6b4a2b', gloss: 0.08 }, gold = { color: '#e9b62c', gloss: 0.85, glow: 0.1 }, black = paint('#1c1a16', 0.5);
  m.part('twig', () => tube(m, smooth([[-1.5, 2.86, 0], [-0.6, 2.98, 0], [0.3, 2.96, 0], [1.5, 3.12, 0]], 30), 0.12, wood, { n: 22, up: [0, 0, 1], tag: 'twig' }));
  m.part('stalk', () => tube(m, [[0, 2.62, 0], [0, 2.76, 0], [0, 2.88, 0.02]], 0.055, black, { n: 14, over: 'twig', tag: 'stalk' }));
  m.part('case', () => turned(m, radius, { n: 90, tag: 'case', over: ['stalk', 'twig'], mat: { color: '#6fc58a', gloss: 0.75, skin: ([x, y, z]) => { const seam = Math.abs(Math.sin(Math.atan2(z, x) * 1 + 0.55 * y)); return mix(mix(jade, pale, Math.max(0, 1 - Math.abs(y - 1.2) / 1.2) * 0.5), deep, Math.max(0, 0.16 - seam) * 3.2); } } }));
  m.part('dots', () => {
    const dot = (a, y, r, mat) => { const q = (a * Math.PI) / 180, R = at(y) + 0.005; oval(m, [R * Math.sin(q), y, R * Math.cos(q)], [r, r, r], mat, { n: 18, rows: 10, over: ['case', 'dash'], noShadow: true, tag: mat === black ? 'dash' : 'dot' }); };
    for (let a = -82; a <= 82; a += 8.2) dot(a, BAND + 0.075, 0.034, black);
    for (let a = -82; a <= 82; a += 8.2) dot(a, BAND, 0.036, gold);
    for (const [a, y] of [[-48, 0.42], [2, 0.36], [-22, 0.74], [38, 0.66], [-62, 1.15], [14, 1.1]]) dot(a, y, 0.045, gold);
  });
  return m;
}
