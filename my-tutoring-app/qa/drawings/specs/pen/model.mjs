/** A blue ballpoint pen with a steel clip and tip. Centimetres. */
import { Model, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2, 9, 9], to: [0, 0.4, 0], fov: 38, size: 1000 };
const blue = paint('#114fae', 0.75), grip = paint('#141a26', 0.3), ink = paint('#1546c0', 0.4), N = 36;

export function build() {
  const m = new Model(), turned = (line, mat, more) => mesh(m, line.map(([x, r]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI; return [x, 0.52 + Math.max(1e-4, r) * Math.cos(a), Math.max(1e-4, r) * Math.sin(a)]; })), { mat, ...more });
  m.move(turnY(32), () => {
    m.part('tip', () => turned(smooth([[-4.62, 0.03], [-4.55, 0.07], [-4.4, 0.09], [-4.36, 0.15], [-3.6, 0.36]], 20), M.chrome, { over: 'grip', tag: 'tip' }));
    m.part('grip', () => turned(Array.from({ length: 41 }, (_, i) => { const x = -3.6 + (i / 40) * 2.2; return [x, 0.35 + 0.07 * ((x + 3.6) / 2.2) + (x < -1.7 && x > -3.3 ? 0.006 * Math.sign(Math.sin(x * 14)) : 0)]; }), grip, { over: 'barrel', tag: 'grip' }));
    m.part('barrel', () => turned([[-1.4, 0.001], [-1.4, 0.44], ...smooth([[-1.36, 0.465], [-1.2, 0.47], [1.2, 0.47], [3.6, 0.43], [3.7, 0.41]], 30)], blue, { over: ['top', 'button'], tag: 'barrel' }));
    m.part('band', () => turned([[0.9, 0.462], [0.92, 0.49], [1.08, 0.49], [1.1, 0.462]], M.chrome, { over: 'barrel', tag: 'band' }));
    m.part('button', () => { turned(smooth([[3.7, 0.4], [3.72, 0.44], [3.85, 0.43], [3.95, 0.3]], 12), M.chrome, { over: 'button', tag: 'top' }); turned(smooth([[3.9, 0.2], [4.5, 0.2], [4.6, 0.16], [4.62, 0.001]], 14), blue, { tag: 'button' }); });
    m.part('clip', () => tube(m, smooth([[3.72, 0.93, 0.2], [3.6, 1.12, 0.28], [2.6, 1.1, 0.26], [1.6, 1.02, 0.22], [1.35, 1.06, 0.24]], 26), 0.13, M.chrome, { up: [0, 1, 0.3], flat: 0.35, over: ['barrel', 'band', 'top'] }));
  });
  // The line it has just drawn.
  m.part('ink', () => m.hose({ pts: smooth([[-4.0, 0.02, 2.5], [-3.4, 0.02, 3.3], [-2.7, 0.02, 2.3], [-2.0, 0.02, 3.3], [-1.3, 0.02, 2.3], [-0.6, 0.02, 3.3], [0.1, 0.02, 2.3], [0.8, 0.02, 3.2], [1.6, 0.02, 2.6]], 40), r: 0.07, mat: ink, noShadow: true }));
  return m;
}
