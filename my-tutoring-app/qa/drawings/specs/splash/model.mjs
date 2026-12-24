/** A splash. */
import { at } from '../../kit/solids.mjs';
import { smooth, mesh, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-1, 3, 9], to: [0, 0.9, 0], fov: 24, size: 900 }, ground = false;

export function build() {
  const m = new Laid(), water = { color: '#2c97d8', gloss: 0.9, glow: 0.06 }, pale = { color: '#7cc8ee', gloss: 0.9, glow: 0.06 }, rnd = dice(21);
  m.part('pool', () => { m.ext({ pts: ellipse(0, 0, 2.1, 1.15, 70).map(([x, y]) => { const a = Math.atan2(y, x), k = 1 + 0.05 * Math.sin(5 * a); return [x * k, y * k]; }), axis: 'y', from: -0.03, to: 0.03, bevel: 0.02, mat: water, crease: 60 }); });
  const N = 96, wall = (h, r0, r1, near) => Array.from({ length: 12 }, (_, i) => { const t = i / 11; return Array.from({ length: N / 2 + 1 }, (_, j) => { const a = (near ? 0 : Math.PI) + (j / (N / 2)) * Math.PI, spike = 0.42 + 0.58 * Math.abs(Math.sin(a * 4.5 + 0.6)) ** 0.8 * (0.8 + 0.2 * Math.sin(a * 2)), y = h * t * spike, r = r0 + (r1 - r0) * t ** 1.6; return [r * Math.cos(a), y, r * 0.55 * Math.sin(a)]; }); });
  m.part('splash', () => { mesh(m, wall(1.7, 0.95, 1.65, false), { mat: water, ring: false }); mesh(m, wall(1.25, 0.95, 1.6, true), { mat: pale, ring: false }); });
  const drop = (x, y, r, d) => m.move(at(x, y, 0.2, d), () => turned(m, smooth([[0.001, -1], [0.75, -0.72], [0.9, -0.1], [0.5, 0.9], [0.001, 2.1]], 16).map(([a, b]) => [a * r, b * r]), { n: 24, mat: pale }));
  m.part('drops', () => { drop(-1.7, 1.75, 0.15, 30); drop(-0.85, 2.3, 0.18, 14); drop(0.1, 2.55, 0.2, 0); drop(0.95, 2.2, 0.16, -16); drop(1.75, 1.7, 0.15, -32); drop(-0.35, 1.75, 0.11, 6); drop(0.5, 1.7, 0.11, -8); });
  return m;
}
