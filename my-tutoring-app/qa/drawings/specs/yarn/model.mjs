/** A ball of red yarn. Decimetres. */
import { Model, add, cross, dot, sub, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 2.8, 8], to: [0.12, 0.8, 0], fov: 23, size: 850 };
const reds = ['#b01324', '#9c0f1e', '#c02636'].map(color => ({ color, gloss: 0.06 }));

export function build() {
  const m = new Model(), R = 0.9, C = [0, 0.92, 0];
  m.part('ball', () => { oval(m, C, [R, R, R], paint('#6d0a16', 0.03), { n: 40, rows: 20, tag: 'core' });
    // Bands of thread wrap the ball in different directions; the last ones lie on top.
    const bands = [[[0.2, 1, 0.1], 0], [[1, 0.25, 0.5], 1], [[-0.6, 0.5, 0.9], 2], [[0.75, 0.7, -0.5], 0], [[-0.35, 0.9, 0.55], 1]], prev = ['core'];
    bands.forEach(([ax, c], b) => { const n = unit(ax), u = unit(cross(n, [0.3, 0.2, 1])), v = cross(n, u), tag = `band${b}`, lift = R + 0.028 * (b + 1), runs = b < 2 ? 15 : 8; for (let k = 0; k < runs; k++) { const h = (k - (runs - 1) / 2) * 0.082 + (b === 2 ? 0.2 : b === 3 ? -0.12 : 0), r = Math.sqrt(Math.max(0, lift * lift - h * h)); if (r < 0.1) continue; let part = []; const out = () => { if (part.length > 2) tube(m, part, 0.045, reds[(c + k) % 3], { n: 8, over: prev.slice(), tag, noShadow: true }); part = []; }; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 2 * Math.PI, d = add(add(n.map(q => q * h), u, r * Math.cos(a)), v, r * Math.sin(a)), p = add(C, d); if (dot(d, sub(view.from, p)) > -0.6) part.push(p); else out(); } out(); } prev.push(tag); }); });
  m.part('end', () => tube(m, smooth([[0.55, 0.16, 0.72], [0.95, 0.05, 0.95], [1.35, 0.05, 0.7], [1.55, 0.05, 0.95], [1.3, 0.05, 1.2], [1.6, 0.05, 1.42], [2.0, 0.05, 1.2]], 40), 0.045, reds[0], { n: 10, up: [0, 1, 0], over: ['core', 'band0', 'band1', 'band2', 'band3', 'band4'] }));
  return m;
}
