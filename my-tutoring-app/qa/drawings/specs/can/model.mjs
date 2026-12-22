/** A tin can of tomatoes: steel, with a ring to open it and a paper label with a tomato and no words. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.5, 3.6, 7.2], to: [0, 0.74, 0], fov: 17, size: 1000 };
const steel = { color: '#b9c1cc', metal: 1, gloss: 0.68 }, red = linear('#c81e1e'), R = 0.62, H = 1.5;

export function build() {
  const m = new Model(), front = Math.atan2(7.2, -1.5);
  const turn = (line, n = 64) => line.map(([r, y]) => Array.from({ length: n }, (_, j) => { const a = (j / n) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), y, Math.max(1e-4, r) * Math.sin(a)]; }));
  /** A place on the label: u across from its middle, v up. */
  const on = (u, v, lift = 0.008) => { const a = front - u / R; return [(R + lift) * Math.cos(a), v, (R + lift) * Math.sin(a)]; };
  const ripe = (p) => { const u = (front - Math.atan2(p[2], p[0])) * R; return mix(red, linear('#e8604a'), 0.8 - Math.hypot(u + 0.11, p[1] - 0.78) * 7); };
  m.part('can', () => {
    mesh(m, turn(smooth([[0.58, 0], [R + 0.025, 0.01], [R + 0.025, 0.06], [R, 0.08], [R, 0.1]], 10)), { mat: steel, tag: 'low' });
    mesh(m, turn(smooth([[R - 0.02, H - 0.13], [R, H - 0.1], [R, H - 0.07], [R + 0.025, H - 0.05], [R + 0.025, H - 0.005], [R, H], [R - 0.025, H - 0.01]], 16)), { mat: steel, over: 'lid', tag: 'rim' });
  });
  m.part('label', () => {
    const band = (y0, y1, mat, o) => mesh(m, turn(Array.from({ length: 13 }, (_, i) => [R + 0.006, y0 + ((y1 - y0) * i) / 12])), { mat, ...o });
    band(0.09, 1.4, paint('#efe4cc', 0.4), { over: 'rim', tag: 'label' });
    band(0.09, 0.3, paint('#1d6b3a', 0.4), { on: 'label' }); band(1.2, 1.4, paint('#1d6b3a', 0.4), { on: 'label' });
  });
  m.part('tomato', () => {
    decal(m, Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [0.34 * Math.cos(a), 0.69 + 0.27 * Math.sin(a) - 0.05 * Math.exp(-((a - Math.PI / 2) ** 2) * 6)]; }), [0, 0.69], on, { color: '#c81e1e', gloss: 0.5, skin: ripe }, { on: 'label' });
    decal(m, Array.from({ length: 50 }, (_, i) => { const a = (i / 50) * 2 * Math.PI, r = 0.05 + 0.15 * Math.max(0, Math.cos(a * 5 + Math.PI / 2)) ** 1.6; return [r * Math.cos(a), 0.92 + r * 0.8 * Math.sin(a)]; }), [0, 0.92], (u, v) => on(u, v, 0.014), paint('#1c6e2c', 0.3), { on: 'label' });
  });
  m.part('lid', () => {
    m.ext({ pts: circle(R - 0.02, 64), axis: 'y', from: H - 0.09, to: H - 0.05, mat: steel, tag: 'lid' });
    for (const r of [0.5, 0.42]) tube(m, circle(r, 48).map(([x, z]) => [x, H - 0.05, z]), 0.014, steel, { loop: true, n: 8, up: [0, 1, 0], over: 'lid' });
    tube(m, circle(0.13, 28).map(([x, z]) => [x - 0.03, H - 0.015, z * 0.9 + 0.12]), 0.026, steel, { loop: true, n: 10, up: [0, 1, 0], over: 'lid' });
    m.ext({ pts: circle(0.05, 20), axis: 'y', from: H - 0.05, to: H - 0.01, bevel: 0.01, mat: steel, over: 'lid' });
  });
  return m;
}
