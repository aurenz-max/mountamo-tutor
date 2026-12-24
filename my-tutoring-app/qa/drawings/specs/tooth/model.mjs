/** A big back tooth. Centimetres. */
import { Model } from '../../kit/solids.mjs';
import { smooth, tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.6, 8.2], to: [0, 1.0, 0], fov: 21, size: 800 };
const white = { color: '#d9dde2', gloss: 0.8 };

export function build() {
  const m = new Model();
  // Two roots go down, and four rounded points stand on the crown.
  m.part('roots', () => { for (const [x, z, tag, over] of [[-0.42, -0.2, 'back', []], [0.42, -0.2, 'back', []], [-0.44, 0.16, 'front', 'back'], [0.44, 0.16, 'front', 'back']]) tube(m, smooth([[x * 1.05, 1.0, z], [x * 1.12, 0.6, z], [x * 1.05, 0.25, z], [x * 0.95, 0.06, z]], 20), (u) => 0.36 * (1 - u * 0.75) ** 0.8, { color: '#d6cfbb', gloss: 0.6 }, { n: 32, tag, over }); });
  m.part('crown', () => { const H = 1.92, bump = (x, z) => 0.17 * (Math.exp(-(((Math.abs(x) - 0.45) / 0.3) ** 2)) * Math.exp(-(((Math.abs(z) - 0.32) / 0.28) ** 2))) - 0.14 * Math.exp(-((x / 0.26) ** 2)) - 0.05 * Math.exp(-((z / 0.14) ** 2)); cushion(m, { x: [-0.92, 0.92], y: [0.62, H], z: [-0.68, 0.68], sq: 3, edge: 2.8, mat: white, n: 84, rows: 46, over: ['back', 'front'], tag: 'crown', shape: ([x, y, z]) => { const up = Math.max(0, (y - 1.25) / 0.67), low = Math.max(0, (1.1 - y) / 0.48); return [x * (1 - 0.06 * low), y + bump(x, z) * up ** 1.5 + low * 0.16 * Math.exp(-((x / 0.28) ** 2)), z]; } }); });
  return m;
}
export { views } from './views.mjs';
