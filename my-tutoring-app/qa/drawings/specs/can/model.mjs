/** A tin can of tomatoes: steel, with a ring to open it and a paper label with a tomato and no words. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, linear, mesh, mix, oval, smooth, tube, turned } from '../../kit/shapes.mjs';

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

/** Tomatoes packed in their juice, filled almost to the lid so that little air is left. */
function inside(m) {
  const juice = paint('#c8301c', 0.6);
  m.part('tomatoes', () => { for (const [y, n, o] of [[0.24, 5, 0], [0.62, 5, 0.6], [1.0, 5, 0.1]]) for (let i = 0; i < n; i++) { const a = o + (i / n) * 2 * Math.PI; oval(m, [0.33 * Math.cos(a), y, 0.33 * Math.sin(a)], [0.21, 0.19, 0.21], juice, { n: 30, rows: 16, tag: 'tomato' }); } });
  m.part('juice', () => turned(m, [[0.5, 1.2], [0.57, 1.21], [0.57, 1.3], [0.001, 1.31]], { n: 56, mat: juice, over: 'tomato' }));
}

export const views = {
  topics: ['tin can', 'tin cans', 'canned food', 'food can'],
  whole: { says: 'A can keeps food good for a long time.' },
  parts: {
    says: 'The label shows what is inside. Pull the ring to open the lid.',
    shows: [
      { name: 'Lid', hue: 'cyan', of: ['lid'], tells: 'It peels off when you pull the ring.', at: [0.07, 1.47, 0.04] },
      { name: 'Label', hue: 'amber', of: ['label', 'tomato'], tells: 'It shows what is inside.', at: [-0.06, 0.65, 0.29] },
      { name: 'Can', hue: 'blue', of: ['can'], tells: 'It is strong steel.', at: [0.08, 1.2, -0.16] },
    ],
  },
  inside: {
    says: 'The food is cooked in the can, and the lid is shut tight. No germs can get in to spoil it.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Juice', hue: 'orange', of: ['juice'], tells: 'It fills the gaps right to the top.', at: [0.07, 1.24, 0.02] },
      { name: 'Tomatoes', hue: 'pink', of: ['tomatoes'], tells: 'They stay good for years.', at: [0.03, 0.52, 0.05] },
    ],
  },
};
