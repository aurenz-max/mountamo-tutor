/** A blue jug with a white inside. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 3.3, 8], to: [0.12, 1.15, 0], fov: 22, size: 900 };
const blue = { color: '#1663b8', gloss: 0.8 }, white = { color: '#d5dbe3', gloss: 0.7 };

export function build() {
  const m = new Model(), N = 80, spout = (a, y) => { const d = Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI)); return Math.exp(-((d / 0.42) ** 2)) * Math.max(0, (y - 1.55) / 0.75) ** 1.5; };
  const turn = (line) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, s = spout(a, y), q = r + 0.42 * s; return [q * Math.cos(a), y + 0.14 * s, q * Math.sin(a)]; }));
  const out = smooth([[0.001, 0], [0.58, 0], [0.66, 0.04], [0.84, 0.4], [0.9, 0.8], [0.8, 1.3], [0.62, 1.7], [0.6, 2.0], [0.7, 2.28]], 48), inn = smooth([[0.66, 2.27], [0.56, 2.0], [0.57, 1.7], [0.7, 1.4]], 20);
  m.part('inside', () => mesh(m, turn(inn), { mat: white, flip: true, tag: 'inside' }));
  m.part('handle', () => tube(m, smooth([[0.58, 2.02, 0], [0.98, 2.14, 0], [1.3, 1.85, 0], [1.27, 1.25, 0], [0.84, 0.78, 0]], 26), 0.105, blue, { n: 20, flat: 1.25, over: 'inside', tag: 'handle' }));
  m.part('jug', () => mesh(m, turn(out), { mat: blue, over: ['inside', 'handle'], tag: 'jug' }));
  m.part('rim', () => tube(m, turn([[0.68, 2.28]])[0], 0.035, white, { n: 10, loop: true, up: [0, 1, 0], over: ['inside'], tag: 'rim' }));
  m.part('stripes', () => { for (const [y, w] of [[1.0, 0.045], [0.86, 0.02]]) mesh(m, [-w, 0, w].map(e => { const q = out.reduce((b, c) => (Math.abs(c[1] - y - e) < Math.abs(b[1] - y - e) ? c : b))[0] * 1.004; return Array.from({ length: 41 }, (_, i) => { const a = 0.02 + (i / 40) * (Math.PI + 0.02); return [q * Math.cos(a), y + e, q * Math.sin(a)]; }); }), { mat: white, ring: false, both: true, over: 'jug', noShadow: true }); });
  return m;
}
