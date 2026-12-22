/** A crescent moon with craters. */
import { Model, at } from '../../kit/solids.mjs';
import { decal, linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-0.8, 0.5, 9], to: [0, 0, 0], fov: 17, size: 1000 }, ground = false;
const pale = linear('#c9bf9a'), grey = linear('#7f7757');
const pits = [[-0.74, 0.2, 0.13], [-0.66, -0.26, 0.16], [-0.56, 0.6, 0.09], [-0.42, -0.7, 0.1], [-0.85, -0.02, 0.055], [-0.57, 0.4, 0.05], [-0.72, -0.5, 0.05], [-0.16, -0.88, 0.05], [-0.28, 0.83, 0.055]];

export function build() {
  const m = new Model(), n = 64;
  // Outer edge a circle; inner edge a circle set to the right. Each cross-section between them is round.
  const outer = (a) => [Math.cos(a), Math.sin(a)], from = 0.98, rings = Array.from({ length: n + 1 }, (_, i) => {
    const a = from + (i / n) * (2 * Math.PI - 2 * from), [x, y] = outer(a), R = 0.86, c = 0.5, b = Math.atan2(y, x - c), d = [Math.cos(a), Math.sin(a)];
    // where the line from the middle meets the inner circle
    const k = c * d[0] + Math.sqrt(Math.max(0, (c * d[0]) ** 2 - c * c + R * R)), inn = Math.min(0.999, k), mid = (1 + inn) / 2, h = (1 - inn) / 2 + 1e-3;
    return Array.from({ length: 40 }, (_, j) => { const q = (j / 40) * 2 * Math.PI, r = mid + h * Math.cos(q); return [r * d[0], r * d[1], h * 1.15 * Math.sin(q)]; });
  });
  // The place on the near side over a spot (x, y) of the picture.
  const on = (x, y, lift) => { const a = Math.atan2(y, x), d = [Math.cos(a), Math.sin(a)], r = Math.hypot(x, y), R = 0.86, c = 0.5, inn = Math.min(0.999, c * d[0] + Math.sqrt(Math.max(0, (c * d[0]) ** 2 - c * c + R * R))), mid = (1 + inn) / 2, h = (1 - inn) / 2, q = Math.max(-0.995, Math.min(0.995, (r - mid) / h)); return [(mid + h * q) * d[0], (mid + h * q) * d[1], h * 1.15 * Math.sqrt(1 - q * q) + lift]; };
  const round = (x, y, r) => Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * Math.PI; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  m.move(at(0, 0, 0, -14), () => {
    m.part('moon', () => mesh(m, rings, { mat: { color: '#c9bf9a', gloss: 0.15, glow: 0.18, skin: (p) => mix(pale, grey, 0.12 + 0.1 * Math.sin(p[0] * 9 + p[1] * 5) * Math.sin(p[1] * 11)) }, tag: 'moon' }));
    // A crater is a dark bowl inside a bright rim.
    m.part('craters', () => pits.forEach(([x, y, r]) => { decal(m, round(x, y, r), [x, y], (u, v) => on(u, v, 0.004), { color: '#ddd4b2', gloss: 0.1, glow: 0.2 }, { over: 'moon', tag: 'rim' }); decal(m, round(x - r * 0.05, y + r * 0.06, r * 0.84), [x, y], (u, v) => on(u, v, 0.008), { color: '#8b8262', gloss: 0.1, glow: 0.12 }, { over: ['moon', 'rim'] }); }));
  });
  return m;
}
