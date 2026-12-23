/** A long pink wig on a stand. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 1.6, 9], to: [0, -0.45, 0], fov: 24, size: 620 }, ground = false;
const pinks = ['#c23a86', '#d14a96', '#b02f78', '#da5ea4'].map((c) => paint(c, 0.45));

// The stand has a nose, lips and closed eyes pressed into it, all in the same white.
const bump = (x, y, cx, cy, w, h) => Math.exp(-(((x - cx) / w) ** 2) - ((y - cy) / h) ** 2);
const face = (x, y) => 0.2 * bump(x, y, 0, -0.42, 0.1, 0.11) + 0.12 * bump(x, y, 0, -0.22, 0.06, 0.2) - 0.09 * (bump(x, y, 0.27, -0.2, 0.15, 0.09) + bump(x, y, -0.27, -0.2, 0.15, 0.09)) + 0.05 * (bump(x, y, 0.27, -0.23, 0.11, 0.05) + bump(x, y, -0.27, -0.23, 0.11, 0.05)) + 0.09 * bump(x, y, 0, -0.67, 0.15, 0.035) + 0.09 * bump(x, y, 0, -0.76, 0.12, 0.04) - 0.03 * bump(x, y, 0, -0.71, 0.17, 0.02);

export function build() {
  const m = new Model(), wave = (v, k) => 0.05 * Math.sin(v * 9 + k * 1.3) * v;
  // One lock of hair runs from the parting, over the head and down to its end.
  const lock = (a, end, r, k, o) => {
    const c = Math.cos(a), s = Math.sin(a), out = [[0.06, 0.93], [0.45, 0.84], [0.78, 0.5], [0.9, 0.05], [0.93, -0.45], [0.98, -0.95], [0.94, -1.4]].map(([q, y], i) => [c * q * (1 + 0.04 * Math.sin(k * 2)) + wave(i / 6, k), y, 0.05 + s * q * 0.98]);
    tube(m, smooth(out, 30).slice(0, Math.round(30 * end)), (u) => r * Math.min(1, 0.45 + 3 * u) * Math.min(1, 0.06 + 2.6 * (1 - u)), pinks[k % 4], { n: 10, up: [c, 0.2, s], ...o });
  };
  m.part('back', () => { for (let k = 0; k < 15; k++) lock(Math.PI + 0.1 + (k / 14) * (Math.PI - 0.2), 0.97, 0.21, k, { tag: 'back' }); });
  const stand = paint('#c9ced6', 0.3);
  m.part('stand', () => { turned(m, smooth([[0.001, -2.0], [0.62, -2.0], [0.66, -1.92], [0.4, -1.8], [0.27, -1.6], [0.26, -1.2], [0.34, -0.95]], 26), { n: 48, mat: stand, over: 'back', tag: 'neck' }); oval(m, [0, -0.2, 0.05], [0.72, 0.98, 0.74], stand, { n: 60, rows: 38, over: ['neck', 'back'], tag: 'head', shape: ([x, y, z]) => [x * (1 + 0.14 * (y + 0.2)), y, z > 0 ? z + face(x, y) : z] }); });
  // The cap of hair, the fringe over the forehead, and the long locks in front of the ears.
  const under = ['back', 'neck', 'head'];
  m.part('fringe', () => { for (let k = 0; k < 11; k++) { const a = 0.55 + (k / 10) * (Math.PI - 1.1); lock(a, 0.47 + 0.02 * Math.sin(k * 2.1), 0.17, k + 1, { over: under, tag: 'fringe' }); } });
  m.part('sides', () => { for (const [i, a] of [-0.25, 0.0, 0.22, 0.42].entries()) for (const s of [0, 1]) lock(s ? Math.PI - a : a, 0.99 - 0.05 * i, 0.19, i * 2 + s, { over: [...under, 'fringe'], tag: 'side' }); });
  return m;
}
