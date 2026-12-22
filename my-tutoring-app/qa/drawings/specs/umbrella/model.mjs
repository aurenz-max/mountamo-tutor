/** An open umbrella with red and white panels. Decimetres. */
import { Model, at, turnX } from '../../kit/solids.mjs';
import { mesh, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 1.4, 10], to: [0, 0.02, 0], fov: 27, size: 1000 }, ground = false;
const red = { color: '#bd0f22', gloss: 0.3 }, white = { color: '#e2e6ec', gloss: 0.3 }, steel = { color: '#8d97a6', gloss: 0.7 }, wood = { color: '#7b4418', gloss: 0.6 };

export function build() {
  const m = new Model(), R = 1.75, H = 1.0, K = 8;
  m.move(at(0, 0.45, 0, 13).multiply(turnX(17)), () => {
    // Between two ribs the cloth is pulled in, so each panel's edge is a shallow curve.
    const on = (a, u) => { const s = (((a / (2 * Math.PI)) * K) % 1 + 1) % 1, dip = Math.sin(Math.PI * s), r = R * u * (1 - 0.1 * dip * u); return [r * Math.cos(a), H * (1 - u ** 2.1) + 0.06 * dip * u * u, r * Math.sin(a)]; };
    const order = Array.from({ length: K }, (_, i) => i).sort((a, b) => Math.sin(((a + 0.5) / K) * 2 * Math.PI) - Math.sin(((b + 0.5) / K) * 2 * Math.PI));
    m.part('shaft', () => { m.rod([0, -1.75, 0], [0, 0.95, 0], 0.045, steel, { tag: 'shaft' }); tube(m, smooth([[0, -1.6, 0], [0, -1.95, 0], [0.06, -2.2, 0], [0.27, -2.32, 0], [0.47, -2.2, 0], [0.52, -2.02, 0]], 26), 0.085, wood, { over: 'shaft', tag: 'handle' }); });
    m.part('cloth', () => order.forEach((i, q) => mesh(m, Array.from({ length: 15 }, (_, p) => Array.from({ length: 11 }, (_, j) => on(((i + j / 10) / K) * 2 * Math.PI, 0.02 + (p / 14) * 0.98))), { mat: i % 2 ? red : white, ring: false, tag: `panel${q}`, over: ['shaft', ...Array.from({ length: q }, (_, k) => `panel${k}`)] })));
    m.part('ribs', () => { for (let i = 0; i < K; i++) { const a = (i / K) * 2 * Math.PI, p = on(a, 1); m.ball({ at: p, r: 0.045, mat: steel, over: Math.sin(a) < -0.1 ? undefined : order.map((_, k) => `panel${k}`) }); } });
    m.part('tip', () => turned(m, [[0.07, 0.96], [0.075, 1.02], [0.04, 1.08], [0.035, 1.3], [0.001, 1.34]], { n: 20, mat: steel, over: order.map((_, k) => `panel${k}`) }));
  });
  return m;
}
