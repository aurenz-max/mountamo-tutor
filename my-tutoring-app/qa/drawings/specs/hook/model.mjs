/** A steel hook on a ring. Centimetres divided by two. */
import { Model, at, circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.9, 1.3, 8.8], to: [0, 0.05, 0], fov: 23, size: 780 }, ground = false;
const steel = paint('#8f9baa', 0.9), dark = paint('#6c7886', 0.8);

export function build() {
  const m = new Model(), R = 0.72, p = [[0, 1.05, 0], [0, 0.6, 0], [0, 0.2, 0], [0, -0.2, 0], ...Array.from({ length: 13 }, (_, i) => { const a = rad(-i * 15); return [-R + R * Math.cos(a), -0.55 + R * Math.sin(a), 0]; }), [-1.41, -0.28, 0], [-1.33, -0.02, 0], [-1.2, 0.2, 0]];
  m.move(at(0.62, 0, 0), () => {
    m.part('ring', () => tube(m, circle(0.36, 44).map(([x, y]) => [x * 0.35, 1.72 + y, x * 0.94]), 0.095, dark, { n: 18, loop: true, up: [0.94, 0, -0.35], tag: 'ring' }));
    m.part('eye', () => tube(m, circle(0.27, 40).map(([x, y]) => [x, 1.24 + y, 0]), 0.105, steel, { n: 20, loop: true, over: 'ring', tag: 'eye' }));
    // The bar is thickest at the bend and runs out to a point.
    m.part('hook', () => tube(m, smooth(p, 80), (u) => 0.115 + 0.07 * Math.sin(Math.PI * Math.min(1, u * 1.05)) ** 2 - (u > 0.8 ? 0.113 * ((u - 0.8) / 0.2) ** 1.5 : 0), steel, { n: 28, over: ['ring', 'eye'], tag: 'hook' }));
    m.part('collar', () => m.move(at(0, 0.86, 0), () => m.lathe({ line: [[0.13, -0.06], [0.18, -0.04], [0.18, 0.05], [0.13, 0.08]], n: 32, mat: dark, over: ['hook', 'eye', 'ring'] })));
    m.part('ring', () => tube(m, Array.from({ length: 16 }, (_, i) => { const a = rad(-70 + i * 7); return [0.36 * Math.cos(a) * 0.35, 1.72 + 0.36 * Math.sin(a), 0.36 * Math.cos(a) * 0.94]; }), 0.095, dark, { n: 18, up: [0.94, 0, -0.35], over: ['eye', 'ring'] }));
  });
  return m;
}
