/** A round burger bun with sesame seeds. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.4, 7.4], to: [0, 0.52, 0], fov: 21, size: 1000 };
const crust = linear('#9c5015'), pale = linear('#d79a4c'), crumb = linear('#e6c893');

export function build() {
  const m = new Model(), N = 72, turn = (line) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = Math.max(1e-4, r) * (1 + 0.012 * Math.sin(3 * a)); return [q * Math.cos(a), y, q * Math.sin(a)]; }));
  const top = [[0.9, 0.36], [1.1, 0.38], [1.19, 0.5], [1.17, 0.7], [1.02, 0.93], [0.74, 1.1], [0.38, 1.18], [0.001, 1.2]], smoothTop = smooth(top, 44);
  m.part('bottom', () => mesh(m, turn(smooth([[0.001, 0], [0.98, 0], [1.13, 0.07], [1.15, 0.2], [1.1, 0.33], [0.001, 0.335]], 30)), { mat: { color: '#d79a4c', gloss: 0.15, skin: (p) => mix(pale, crust, 0.1 + p[1]) }, tag: 'bottom' }));
  m.part('top', () => mesh(m, turn(smoothTop), { mat: { color: '#9c5015', gloss: 0.62, skin: (p) => mix(pale, crust, 0.2 + (p[1] - 0.45) * 2.2) }, over: 'bottom', tag: 'top' }));
  m.part('seeds', () => {
    for (let i = 0; i < 74; i++) {
      const r = 0.95 * Math.sqrt((i + 0.4) / 74), a = i * 2.39996, near = smoothTop.filter(([, y]) => y > 0.75), k = near.reduce((b, q) => (Math.abs(q[0] - r) < Math.abs(b[0] - r) ? q : b)), x = r * Math.cos(a), z = r * Math.sin(a), y = k[1] + (k[0] - r) * 0.45;
      if (z < -0.5) continue;
      const t = a * 1.7, d = [Math.cos(t) * 0.055, -0.55 * (x * Math.cos(t) + z * Math.sin(t)) * 0.055 / 1.0, Math.sin(t) * 0.055];
      m.hose({ pts: [[x - d[0], y + 0.012 - d[1], z - d[2]], [x, y + 0.018, z], [x + d[0], y + 0.012 + d[1], z + d[2]]], r: 0.028, mat: paint('#ead9ae', 0.35), over: 'top', noShadow: true });
    }
  });
  return m;
}
