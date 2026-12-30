/** A firefighter's helmet: a ribbed red dome, a wide brim that is longest at the back, and a front shield. Decimetres. */
import { turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { Laid, written } from '../../kit/laid.mjs';

export const view = { from: [-4.4, 3.2, 6.6], to: [0.1, 0.72, -0.1], fov: 26, size: 1000 };
const red = { color: '#bf1420', gloss: 0.65 }, dark = paint('#7d0b14', 0.4), gold = { color: '#e3aa2f', metal: 0.7, gloss: 0.7 }, black = paint('#12151d', 0.3), white = paint('#eef1f5', 0.4);

export function build() {
  const m = new Laid(), N = 88;
  m.part('brim', () => {
    // a = 90 degrees is the front. The brim is short there and long at the back.
    const out = (a) => 0.42 + 0.62 * Math.max(0, -Math.sin(a)) ** 1.6 + 0.08 * Math.max(0, Math.sin(a)), edge = (v) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = 1.0 + v * out(a); return [q * Math.cos(a) * 0.95, 0.3 - 0.2 * v ** 1.5 * (1 + 0.5 * Math.max(0, -Math.sin(a))), q * Math.sin(a) * 1.1]; });
    mesh(m, [0, 0.2, 0.4, 0.6, 0.8, 1].map(edge), { mat: red, ring: true, both: true, tag: 'brim' });
    tube(m, edge(1), 0.045, black, { up: [0, 1, 0], loop: true, n: 10, tag: 'rim', over: 'brim' });
  });
  const line = smooth([[1.0, 0.26], [1.01, 0.5], [0.96, 0.8], [0.82, 1.12], [0.58, 1.34], [0.3, 1.44], [0.001, 1.47]], 34), on = (r, y, a, k = 1) => [r * k * Math.cos(a) * 0.95, 0.26 + (y - 0.26) * k, r * k * Math.sin(a) * 1.1];
  m.part('dome', () => mesh(m, line.map(([r, y]) => Array.from({ length: N }, (_, j) => on(Math.max(1e-4, r), y, (j / N) * 2 * Math.PI))), { mat: red, over: ['brim', 'rim'], tag: 'dome' }));
  m.part('ribs', () => { for (let i = 0; i < 8; i++) { const a = Math.PI / 2 + (i * Math.PI) / 4; if (Math.cos(a) * -4.4 + Math.sin(a) * 6.6 < -5.5) continue; tube(m, line.slice(3).map(([r, y]) => on(Math.max(1e-4, r), y, a, 1.01)), 0.055, red, { n: 10, up: [Math.sin(a), 0, -Math.cos(a)], over: ['dome', 'brim', 'rim'], tag: 'rib' }); } });
  m.part('band', () => mesh(m, [[1.02, 0.29], [1.035, 0.31], [1.035, 0.45], [1.02, 0.47]].map(([r, y]) => Array.from({ length: N }, (_, j) => on(r, y, (j / N) * 2 * Math.PI))), { mat: { color: '#e9c51c', gloss: 0.4 }, over: ['dome', 'brim', 'rim', 'rib'], tag: 'band' }));
  m.part('shield', () => m.move(turnX(-14).setPosition(0, 0.42, 1.2), () => {
    const half = smooth([[0, 0], [0.34, 0.08], [0.46, 0.4], [0.42, 0.8], [0.5, 1.02], [0.26, 1.06], [0, 1.24]], 26), pts = [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])], c = (k) => pts.map(([x, y]) => [x * k, 0.6 + (y - 0.6) * k]);
    m.ext({ pts, from: 0, to: 0.07, bevel: 0.025, mat: gold, crease: 50, over: ['dome', 'band', 'rib', 'brim', 'rim'], tag: 'shield' }); m.marks([c(0.84)], 0.07, black); m.lines(written('7', 0, 0.58, 0.44), 0.07, 0.1, white);
  }));
  return m;
}
