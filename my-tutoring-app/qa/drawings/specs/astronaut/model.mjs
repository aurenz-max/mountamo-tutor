/** An astronaut waving. The gold visor hides the face. */
import { at, circle, rect, round, turnY, add, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, mesh, decal, tube, cushion, oval, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.72, { up: 0.9, side: 1.3 });

export function build() {
  const m = new Laid(), suit = { color: '#dfe4ec', gloss: 0.12 }, grey = paint('#8492a6', 0.35), blue = paint('#1d62b8', 0.4), red = paint('#c8262c', 0.4), orange = paint('#e8821e', 0.4);
  const band = (p, d, r, mat, h = 0.07) => tube(m, [add(p, d, -h), add(p, d, h)], r, mat, { n: 28, ends: false });
  m.part('backpack', () => m.box({ x: [-0.82, 0.82], y: [1.3, 2.75], z: [-0.95, -0.35], r: 0.14, bevel: 0.08, mat: paint('#a9b4c4', 0.3) }));
  m.part('legs', () => { for (const s of [-1, 1]) { tube(m, smooth([[s * 0.3, 1.25, 0], [s * 0.36, 0.8, 0.03], [s * 0.38, 0.32, 0]], 16), (t) => 0.33 - 0.04 * t + 0.015 * Math.sin(t * 22), suit, { n: 20 }); band([s * 0.365, 0.76, 0.03], [s * 0.05, -1, 0], 0.335, grey, 0.04); } });
  m.part('boots', () => { for (const s of [-1, 1]) { cushion(m, { x: [s * 0.42 - 0.3, s * 0.42 + 0.3], y: [0.02, 0.44], z: [-0.34, 0.52], sq: 3, edge: 3, mat: paint('#c3ccd8', 0.25) }); m.box({ x: [s * 0.42 - 0.29, s * 0.42 + 0.29], y: [0, 0.09], z: [-0.3, 0.46], r: 0.02, bevel: 0.02, mat: paint('#39455a', 0.2) }); } });
  m.part('body', () => { cushion(m, { x: [-0.76, 0.76], y: [1.0, 2.5], z: [-0.45, 0.45], sq: 3, edge: 3, mat: suit, shape: ([x, y, z]) => [x * (y > 1.7 ? 1 : 0.9 + 0.1 * (y - 1) / 0.7), y, z] }); });
  m.part('belt', () => { mesh(m, [1.2, 1.32].map(y => Array.from({ length: 48 }, (_, j) => { const a = (j / 48) * 2 * Math.PI, p = (v) => Math.sign(v) * Math.abs(v) ** 0.75; return [0.69 * p(Math.cos(a)), y, 0.44 * p(Math.sin(a))]; })), { mat: blue }); });
  const arm = (pts) => { tube(m, smooth(pts, 18), (t) => 0.27 - 0.04 * t + 0.012 * Math.sin(t * 26), suit, { n: 20 }); };
  m.part('arms', () => {
    arm([[0.66, 2.2, 0], [1.05, 1.85, 0.05], [1.15, 1.3, 0.16]]); band([1.15, 1.26, 0.17], unit([0.05, -1, 0.15]), 0.245, red, 0.05); oval(m, [1.17, 1.02, 0.2], [0.21, 0.24, 0.2], paint('#aab5c6', 0.2)); oval(m, [1.02, 1.05, 0.33], [0.08, 0.15, 0.08], paint('#aab5c6', 0.2));
    arm([[-0.62, 2.2, 0], [-1.12, 2.15, 0.05], [-1.42, 2.55, 0.1], [-1.5, 3.0, 0.12]]); band([-1.5, 3.02, 0.12], unit([-0.1, 1, 0.03]), 0.245, red, 0.05);
    const g = paint('#aab5c6', 0.2); oval(m, [-1.54, 3.28, 0.13], [0.24, 0.24, 0.17], g); for (const [x, y, dx, dy] of [[-1.72, 3.42, -0.1, 0.24], [-1.6, 3.48, -0.03, 0.27], [-1.46, 3.47, 0.05, 0.25], [-1.35, 3.27, 0.2, 0.13]]) tube(m, [[x, y, 0.14], [x + dx / 2, y + dy / 2, 0.15], [x + dx, y + dy, 0.15]], 0.078, g, { n: 16 });
  });
  m.part('collar', () => tube(m, circle(0.52, 48).map(([x, z]) => [x, 2.5, z * 0.85]), 0.09, grey, { n: 14, loop: true, up: [0, 1, 0] }));
  m.part('helmet', () => { oval(m, [0, 3.1, 0], [0.8, 0.76, 0.74], suit, { n: 40, rows: 22 }); for (const s of [-1, 1]) m.move(at(s * 0.74, 3.08, 0).multiply(turnY(90 * s)), () => m.ext({ pts: circle(0.2, 32), from: 0, to: 0.12, bevel: 0.04, mat: grey })); });
  m.part('visor', () => { const on = (u, v, k = 1.03) => { const y = v * 0.76, q = Math.sqrt(Math.max(0, 1 - v * v)); return [0.8 * k * q * Math.sin(u), 3.1 + y * k, 0.74 * k * q * Math.cos(u)]; }, o = Array.from({ length: 60 }, (_, i) => { const a = (i / 60) * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a); return [0.95 * Math.sign(c) * Math.abs(c) ** 0.72, 0.0 + 0.55 * Math.sign(s) * Math.abs(s) ** 0.72]; });
    const hi = linear('#e8a02c'), lo = linear('#5a3208'); decal(m, o, [0, 0], on, { color: '#a8661a', gloss: 0.95, skin: ([, y]) => mix(lo, hi, (y - 2.68) / 0.75) }); tube(m, o.map(([u, v]) => on(u, v, 1.03)), 0.055, grey, { n: 12, loop: true });
    decal(m, smooth([[-0.72, 0.1], [-0.68, 0.36], [-0.4, 0.44], [-0.44, 0.34], [-0.58, 0.27], [-0.62, 0.08]], 30, true), [-0.6, 0.31], (u, v) => on(u, v, 1.045), { color: '#fff4d8', glow: 0.8, gloss: 0 }, { noShadow: true }); });
  m.part('controls', () => { m.box({ x: [-0.42, 0.42], y: [1.62, 2.12], z: [0.4, 0.6], r: 0.06, bevel: 0.03, mat: paint('#b4bfce', 0.35) }); m.marks([round(rect(-0.34, 1.88, 0.02, 2.04), 0.03)], 0.6, paint('#173a66', 0.6)); for (const [x, y, c] of [[0.14, 1.96, '#d8262c'], [0.31, 1.96, '#22a850'], [-0.26, 1.74, '#e8a81c'], [-0.08, 1.74, '#1f7ad0']]) m.ext({ pts: circle(0.055, 20, x, y), from: 0.6, to: 0.65, bevel: 0.015, mat: paint(c, 0.6) }); m.marks([rect(0.08, 1.7, 0.36, 1.78)], 0.6, orange); });
  return m;
}
