/** A hot spring: a warm pool with rocks round it, and steam. */
import { paint } from '../../kit/materials.mjs';
import { mesh, tube, oval, linear, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-2, 5, 11], to: [0, 1.0, 0], fov: 24, size: 950 };

export function build() {
  const m = new Laid(), rnd = dice(5), water = linear('#1f9cc8'), deep = linear('#0f6aa8'), stones = ['#8b8f98', '#737882', '#9a948b'].map(c => paint(c, 0.1));
  m.part('ground', () => m.ext({ pts: ellipse(0, 0, 2.6, 1.85, 70), axis: 'y', from: -0.18, to: 0, bevel: 0.06, mat: paint('#b98a4e', 0.05), crease: 60 }));
  const rocks = Array.from({ length: 19 }, (_, i) => { const a = (i / 19) * 2 * Math.PI; return [2.05 * Math.cos(a), 1.35 * Math.sin(a), 0.3 + 0.12 * rnd(), i]; }).sort((p, q) => p[1] - q[1]), rock = ([x, z, r, i]) => oval(m, [x, r * 0.45, z], [r * 1.12, r * 0.85, r], stones[i % 3], { sq: 2.8, n: 26, rows: 14 });
  m.part('rocks', () => rocks.filter(r => r[1] < 0.2).forEach(rock));
  m.part('water', () => { mesh(m, Array.from({ length: 12 }, (_, i) => ellipse(0, 0, 1.92 * Math.max(0.002, i / 11), 1.24 * Math.max(0.002, i / 11), 60).map(([x, z]) => [x, 0.16, z])), { mat: { color: '#1f9cc8', gloss: 0.7, skin: ([x, , z]) => mix(deep, water, Math.hypot(x / 1.92, z / 1.24) * 1.3 - 0.2) }, flip: false, both: true }); for (const [x, z, r] of [[-0.8, 0.35, 0.34], [0.7, 0.25, 0.42], [0.05, 0.75, 0.3]]) m.hose({ pts: ellipse(x, z, r, r * 0.6, 28).concat([[x + r, z]]).map(([a, b]) => [a, 0.18, b]), r: 0.02, mat: paint('#a9e2f2', 0.4), noShadow: true }); });
  m.part('rocks', () => rocks.filter(r => r[1] >= 0.2).forEach(rock));
  m.part('steam', () => { for (const [x, z, h, y0] of [[-0.85, -0.1, 1.75, 0.35], [0, 0.1, 2.3, 0.4], [0.85, -0.1, 1.75, 0.35]]) tube(m, Array.from({ length: 40 }, (_, i) => { const t = i / 39; return [x + 0.2 * Math.sin(t * 8.2), y0 + h * t, z]; }), (t) => 0.02 + 0.13 * Math.sin(Math.PI * (0.1 + 0.88 * t)) ** 0.8, { color: '#dbe6ef', gloss: 0.05, glow: 0.35 }, { n: 18, noShadow: true }); });
  return m;
}
