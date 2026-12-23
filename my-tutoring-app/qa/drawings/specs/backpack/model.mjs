/** A red school backpack. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, cushion } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.0, 9], to: [0, 1.3, 0], fov: 22, size: 800 };
const red = paint('#a8121f', 0.22), dark = paint('#1d2738', 0.2), blue = paint('#1b4f94', 0.22), zip = { color: '#c9a23a', metal: 0.8, gloss: 0.7 };

export function build() {
  const m = new Model(), body = (y) => 1 - 0.16 * Math.max(0, (y - 1.5) / 1) ** 2;
  m.part('straps', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.5, 2.2, -0.35], [s * 0.72, 1.9, -0.75], [s * 0.78, 1.1, -0.85], [s * 0.7, 0.4, -0.4]], 14), 0.13, dark, { n: 14, flat: 0.45, tag: 'strap' }); tube(m, smooth([[-0.2, 2.4, -0.2], [-0.17, 2.68, -0.2], [0, 2.75, -0.2], [0.17, 2.68, -0.2], [0.2, 2.4, -0.2]], 16), 0.055, dark, { n: 12, tag: 'strap' }); });
  m.part('bag', () => cushion(m, { x: [-0.95, 0.95], y: [0, 2.55], z: [-0.5, 0.42], sq: 5, edge: 4.5, mat: red, n: 56, rows: 28, over: 'strap', tag: 'bag', shape: ([x, y, z]) => [x * body(y), y, z * (1 - 0.1 * (y / 2.5))] }));
  // The main zip runs over the top like an arch.
  const o = { over: 'bag' };
  m.part('zip', () => { const arch = smooth([[-0.86, 1.0], [-0.86, 1.7], [-0.7, 2.15], [-0.3, 2.34], [0, 2.36], [0.3, 2.34], [0.7, 2.15], [0.86, 1.7], [0.86, 1.0]], 40), z = (x, y) => 0.405 * (1 - 0.1 * (y / 2.5)) * (1 - 0.3 * Math.max(0, Math.abs(x) - 0.6)) - 0.12 * Math.max(0, y - 2.1) * 2; tube(m, arch.map(([x, y]) => [x, y, z(x, y)]), 0.035, dark, { n: 8, ...o, tag: 'zip' }); tube(m, arch.map(([x, y]) => [x, y, z(x, y) + 0.03]), 0.012, zip, { n: 6, ...o, over: ['bag', 'zip'] }); m.box({ x: [0.6, 0.68], y: [1.95, 2.18], z: [0.4, 0.43], r: 0.03, bevel: 0.01, mat: zip, over: ['bag', 'zip'] }); });
  m.part('pocket', () => {
    cushion(m, { x: [-0.7, 0.7], y: [0.16, 1.24], z: [0.2, 0.74], sq: 5, edge: 4.5, mat: blue, n: 48, rows: 22, over: ['bag', 'zip'], tag: 'pocket' });
    tube(m, smooth([[-0.62, 0.98, 0.7], [-0.3, 1.02, 0.735], [0.3, 1.02, 0.735], [0.62, 0.98, 0.7]], 14), 0.03, dark, { n: 8, over: 'pocket', tag: 'pz' }); tube(m, smooth([[-0.62, 0.98, 0.72], [-0.3, 1.02, 0.76], [0.3, 1.02, 0.76], [0.62, 0.98, 0.72]], 14), 0.011, zip, { n: 6, over: ['pocket', 'pz'] });
    m.box({ x: [-0.44, -0.37], y: [0.78, 1.0], z: [0.76, 0.785], r: 0.03, bevel: 0.01, mat: zip, over: ['pocket', 'pz'] });
    m.ext({ pts: Array.from({ length: 10 }, (_, i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.1 : 0.23; return [0.12 + r * Math.cos(a), 0.56 + r * Math.sin(a)]; }), from: 0.735, to: 0.755, mat: paint('#e0a80a', 0.3), over: 'pocket' });
  });
  return m;
}
