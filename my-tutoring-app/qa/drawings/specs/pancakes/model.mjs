/** A stack of pancakes. Decimetres times two. */
import { Model, at, circle, rad, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 3.6, 7.8], to: [0, 0.55, 0], fov: 23, size: 850 };
const top = linear('#b4691f'), side = linear('#e6c078'), plate = { color: '#d5dbe3', gloss: 0.7 }, syrup = { color: '#7a3006', gloss: 0.35 }, butter = paint('#e8c04a', 0.4);

export function build() {
  const m = new Model(), K = 5, H = 0.2, prev = ['plate'];
  m.part('plate', () => turned(m, smooth([[0.001, 0.04], [0.9, 0], [1.2, 0.05], [1.62, 0.2], [1.6, 0.23], [1.15, 0.12], [0.001, 0.1]], 40), { n: 80, mat: plate, tag: 'plate' }));
  const spot = [[0.04, 0.02], [-0.06, 0.03], [0.05, -0.03], [-0.03, -0.02], [0.02, 0.02]];
  m.part('pancakes', () => { for (let i = 0; i < K; i++) { const y = 0.1 + i * H, [dx, dz] = spot[i], tag = `p${i}`; m.move(at(dx, y, dz), () => turned(m, [[0.96, 0], [1.05, 0.03], [1.09, 0.09], [1.06, 0.16], [0.98, 0.195], [0.9, 0.2], [0.4, 0.205], [0.001, 0.205]], { n: 72, k: (a) => 1 + 0.018 * Math.sin(3 * a + i * 2) + 0.01 * Math.sin(7 * a + i), mat: { color: '#c8883c', gloss: 0.2, skin: ([x, py, z]) => { const r = Math.hypot(x - dx, z - dz), h = (py - y) / 0.2; return mix(side, top, h > 0.9 && r < 1.0 ? 0.75 + 0.25 * Math.sin(x * 9) * Math.sin(z * 8) : 1.6 * Math.abs(h - 0.5) - 0.1); } }, over: prev.slice(), tag })); prev.push(tag); } });
  const T = 0.1 + K * H + 0.012;
  m.part('syrup', () => { const pts = circle(1, 72).map(([c, s]) => { const a = Math.atan2(s, c), r = 0.66 + 0.09 * Math.sin(3 * a + 1) + 0.07 * Math.sin(5 * a); return [r * c, r * s]; }); mesh(m, [[1, 0], [0.97, 0.028], [0.85, 0.036], [0.01, 0.036]].map(([k, h]) => pts.map(([x, z]) => [x * k, T + h, z * k])), { mat: syrup, over: prev, tag: 'pool' }); for (const [a, l, w] of [[62, 0.62, 0.1], [95, 0.88, 0.12], [128, 0.5, 0.09], [30, 0.4, 0.08], [156, 0.66, 0.09]]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); tube(m, smooth([[0.55 * c, T + 0.0, 0.55 * s], [0.92 * c, T - 0.0, 0.92 * s], [1.08 * c, T - 0.12, 1.08 * s], [1.12 * c, T - l * 0.6, 1.12 * s], [1.12 * c, T - l, 1.12 * s]], 22), (u) => w * (0.75 + 0.45 * u ** 3), syrup, { n: 16, flat: 0.6, up: [-s, 0, c], over: [...prev, 'pool'], tag: 'drip' }); } });
  m.part('butter', () => m.move(at(-0.02, T + 0.035, -0.02).multiply(turnY(24)), () => m.box({ x: [-0.24, 0.24], y: [0, 0.16], z: [-0.24, 0.24], r: 0.05, bevel: 0.04, mat: butter, over: [...prev, 'pool', 'drip'] })));
  return m;
}

export const views = {
  topics: ['pancake', 'pancakes'],
  whole: { says: 'Pancakes are flat, round and warm.' },
  parts: {
    says: 'Butter melts on the hot stack. Syrup runs down the sides.',
    shows: [
      { name: 'Butter', hue: 'orange', of: ['butter'], tells: 'It melts because the pancakes are hot.', at: [-0.07, 1.22, -0.02] },
      { name: 'Syrup', hue: 'pink', of: ['syrup'], tells: 'It is sweet and runs down slowly.', at: [-0.42, 1.17, 0.41] },
      { name: 'Pancakes', hue: 'amber', of: ['pancakes'], tells: 'They are made from flour, milk and eggs.', at: [-0.36, 0.07, 0.18] },
      { name: 'Plate', hue: 'blue', of: ['plate'], tells: 'It catches the drips.', at: [-1.39, 0.06, -0.16] },
    ],
  },
};
