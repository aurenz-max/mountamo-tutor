/** A brain from the side. Its front is on the left. Centimetres. */
import { Body } from '../../kit/flesh.mjs';

const A = 7.4, B = 5.2, D = 5.6; // half its length, height and one half's depth
const onto = (x, y) => D * Math.sqrt(Math.max(0, 1 - (x / A) ** 2 - (y / B) ** 2));
export function build() {
  const b = new Body(), T = (name, st, q) => b.tube(name, st, { k: 0.12, steps: 4, ...q });
  T('core', [[-2.6, 0.7, 0, 3.7, 4.7], [0, 1.0, 0, 4.1, 5.0], [2.8, 0.7, 0, 3.6, 4.7]], { k: 0.6 });
  // Folds: fat ropes that wander over each lobe, side by side, with a groove between them.
  const rope = (name, pts, r = 0.62) => { const st = []; for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 5; k++) { const t = k / 5; st.push(pts[i].map((v, c) => v + (pts[i + 1][c] - v) * t)); } st.push(pts.at(-1)); T(name, st.map(([x, y], i) => { const w = 0.26 * Math.sin(i * 1.05 + pts[0][0] * 2 + pts[0][1] * 3), a = st[Math.max(0, i - 1)], c = st[Math.min(st.length - 1, i + 1)], dx = c[0] - a[0], dy = c[1] - a[1], l = Math.hypot(dx, dy) || 1, X = x - dy / l * w, Y = y + dx / l * w; return [X, Y, onto(X * 0.97, Y * 0.97) * 0.9 - 0.15, r, r]; }), { k: 0.1, steps: 3 }); };
  // The front lobe: three long folds that run forward, and one that stands up before the middle groove.
  rope('front', [[-0.5, 4.5], [-2.6, 4.2], [-4.6, 3.3], [-6.1, 1.8], [-6.7, 0.2]]); rope('front', [[-1.1, 3.2], [-2.8, 3.0], [-4.4, 2.2], [-5.5, 0.9], [-5.8, -0.5]]); rope('front', [[-1.5, 1.9], [-2.9, 1.8], [-4.1, 1.0], [-4.7, -0.1], [-4.9, -1.2]]); rope('front', [[-1.9, 0.6], [-3.0, 0.5], [-3.6, -0.3], [-3.8, -1.3]]);
  rope('front', [[0.4, 4.6], [0.0, 3.2], [-0.4, 1.8], [-0.9, 0.5]]); rope('front', [[-6.5, -0.9], [-5.3, -1.7], [-3.9, -2.0]], 0.55);
  // The top lobe, behind the groove.
  rope('top', [[1.7, 4.5], [1.2, 3.1], [0.7, 1.7], [0.2, 0.5]]); rope('top', [[2.6, 4.2], [3.6, 3.7], [4.6, 3.0]]); rope('top', [[2.4, 3.0], [3.4, 2.5], [4.4, 1.9]]); rope('top', [[1.9, 1.8], [2.9, 1.3], [3.8, 0.8]]); rope('top', [[1.4, 0.6], [2.5, 0.2], [3.4, -0.3]]);
  // The back lobe.
  rope('back', [[5.4, 2.6], [6.2, 1.6], [6.7, 0.4]]); rope('back', [[5.3, 1.4], [5.7, 0.4], [5.9, -0.7]]); rope('back', [[4.6, 0.3], [4.7, -0.6], [4.8, -1.5]], 0.6); rope('back', [[6.8, -0.4], [6.4, -1.3], [5.7, -1.9]], 0.55);
  // The side lobe, like the thumb of a mitten.
  rope('side', [[-3.3, -1.9], [-1.6, -0.9], [0.2, -0.6], [2.0, -0.8], [3.7, -1.4]]); rope('side', [[-3.4, -2.7], [-1.7, -2.0], [0.2, -1.8], [2.1, -2.0], [3.7, -2.6]]); rope('side', [[-2.7, -3.4], [-1.2, -3.1], [0.5, -3.0], [2.2, -3.1], [3.4, -3.4]], 0.58);
  // The little brain has thin level folds, and the stem goes down to the back.
  T('little', [[3.2, -3.6, 0.6, 1.5, 2.6], [4.7, -3.4, 0.4, 1.6, 2.7], [5.8, -2.9, 0.2, 0.9, 1.8]], { k: 0.3 });
  T('stem', [[0.6, -3.0, 0.2, 1.3, 1.3], [1.4, -4.4, 0.2, 1.35, 1.3], [1.9, -5.8, 0.1, 0.95, 0.95], [2.2, -7.4, 0, 0.72, 0.72]], { k: 0.3 });
  return b;
}
export const mats = { pink: { color: '#d99a98', gloss: 0.5 }, rose: { color: '#c98284', gloss: 0.45 }, pale: { color: '#dcc3a8', gloss: 0.45 } };
export const paint = (name, u, up, side, p) => (name === 'little' ? ['rose', 0.72 + 0.34 * Math.abs(Math.sin((p[1] + 0.09 * (p[0] - 4.5) ** 2 * 0.6) * 6.2)) ** 0.5] : name === 'stem' ? 'pale' : name === 'core' ? ['rose', 0.8] : 'pink');
export const creature = { view: { from: [-8, 5, 46], to: [0, -1.2, 0], fov: 20, size: 800 }, floating: true, fill: 0.42, build, mats, paint, base: 'pink', cell: 0.085 };
export { views } from './views.mjs';
