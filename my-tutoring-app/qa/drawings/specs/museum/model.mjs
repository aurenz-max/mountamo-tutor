/** A public building with six columns. Metres divided by four. */
import { at, circle, rect, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5, 4.2, 14], to: [0, 1.6, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), stone = paint('#cfc7b4', 0.12), shade = paint('#a89f8b', 0.1), dark = paint('#3b3a40', 0.1), D = 1;
  m.part('steps', () => { for (let i = 0; i < 4; i++) m.box({ x: [-2.75 + i * 0.12, 2.75 - i * 0.12], y: [i * 0.13, (i + 1) * 0.13], z: [-1.6, 1.62 - i * 0.2], bevel: 0.015, mat: i % 2 ? shade : stone }); });
  m.part('hall', () => { m.box({ x: [-2.1, 2.1], y: [0.52, 2.45], z: [-1.5, 0.35], mat: shade }); m.marks([rect(-0.45, 0.52, 0.45, 1.95)], 0.35, paint('#8a4a22', 0.3)); m.lines([[[0, 0.52], [0, 1.95]]], 0.35, 0.04, dark); m.marks([circle(0.04, 12, -0.09, 1.2), circle(0.04, 12, 0.09, 1.2)], 0.35, paint('#e0b040', 0.6)); for (const x of [-1.6, -0.95, 0.95, 1.6]) m.marks([rect(x - 0.16, 1.0, x + 0.16, 1.85)], 0.35, paint('#24547a', 0.8)); });
  m.part('columns', () => { for (const x of [-2.02, -1.3, -0.58, 0.58, 1.3, 2.02]) { m.box({ x: [x - 0.22, x + 0.22], y: [0.52, 0.62], z: [D - 0.32, D + 0.12], bevel: 0.015, mat: stone }); m.move(at(x, 0, D - 0.1), () => { m.lathe({ line: [[0.165, 0.62], [0.155, 1.2], [0.135, 2.24], [0.2, 2.32]], n: 28, mat: stone }); for (const a of [50, 75, 100, 125]) m.hose({ pts: [0.68, 2.2].map(y => { const r = 0.166 - 0.018 * (y - 0.62); return [r * Math.cos(rad(a)), y, r * Math.sin(rad(a))]; }), r: 0.009, mat: shade, noShadow: true }); }); m.box({ x: [x - 0.21, x + 0.21], y: [2.32, 2.42], z: [D - 0.32, D + 0.12], bevel: 0.015, mat: stone }); } });
  m.part('roof', () => { m.box({ x: [-2.4, 2.4], y: [2.42, 2.72], z: [-1.6, D + 0.18], bevel: 0.02, mat: stone }); m.box({ x: [-2.52, 2.52], y: [2.72, 2.84], z: [-1.65, D + 0.28], bevel: 0.02, mat: stone }); m.ext({ pts: [[-2.5, 2.84], [2.5, 2.84], [0, 3.72]], from: -1.6, to: D + 0.26, bevel: 0.03, mat: stone }); m.marks([[[-1.85, 2.96], [1.85, 2.96], [0, 3.55]]], D + 0.26, shade); m.marks([circle(0.17, 24, 0, 3.17)], D + 0.26, stone); });
  m.part('flag', () => { m.rod([0, 3.7, 0], [0, 5.0, 0], 0.035, paint('#cfd6de', 0.6), { n: 12 }); mesh(m, Array.from({ length: 21 }, (_, i) => [0, 0.5, 1].map(v => { const u = i / 20; return [0.03 + 1.05 * u, 4.95 - 0.6 * v + 0.05 * Math.sin(u * 7), 0.12 * Math.sin(u * 8)]; })), { mat: paint('#1f66b8', 0.15), ring: false }); });
  return m;
}
