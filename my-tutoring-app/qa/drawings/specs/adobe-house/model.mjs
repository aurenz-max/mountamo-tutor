/** A flat-roofed clay house of the dry American Southwest: soft-edged walls, roof beams that poke out, a blue door. Metres. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-6.5, 5.6, 13], to: [0.05, 1.45, 0.2], fov: 25, size: 1000 };
const clay = paint('#c47a46', 0.04), dark = paint('#8f5229', 0.03), wood = paint('#6b4424', 0.12), blue = paint('#1b78b4', 0.35), night = paint('#17293f', 0.7), green = paint('#3c8a4a', 0.12);

export function build() {
  const m = new Laid(), F = 1.75;
  m.part('ground', () => m.ext({ pts: round(rect(-3.1, -2.6, 2.9, 1.9), 1.2, 14).map(([x, y]) => [x, y]), axis: 'y', from: -0.14, to: 0, bevel: 0.05, mat: paint('#d9ab6a', 0.02), crease: 60 }));
  const roofOf = (x0, x1, z0, z1, y) => m.paint({ p: [[x0 + 0.17, y, z0 + 0.17], [x1 - 0.17, y, z0 + 0.17], [x1 - 0.17, y, z1 - 0.17], [x0 + 0.17, y, z1 - 0.17]], n: [0, 1, 0], mat: dark });
  const beams = (x0, x1, n, y, z) => { for (let i = 0; i < n; i++) { const x = x0 + ((x1 - x0) * i) / (n - 1); m.rod([x, y, z], [x, y, z + 0.27], 0.075, wood, { n: 18, bevel: 0.015 }); } };
  const pane = (x0, y0, x1, y1, z) => { m.ext({ pts: round(rect(x0, y0, x1, y1), 0.05), from: z, to: z + 0.03, bevel: 0.01, mat: blue }); m.marks([rect(x0 + 0.07, y0 + 0.07, (x0 + x1) / 2 - 0.025, y1 - 0.07), rect((x0 + x1) / 2 + 0.025, y0 + 0.07, x1 - 0.07, y1 - 0.07)], z + 0.03, night); };
  m.part('walls', () => { m.box({ x: [-0.55, 2.15], y: [0, 3.05], z: [-1.5, 0.1], bevel: 0.12, mat: clay }); roofOf(-0.55, 2.15, -1.5, 0.1, 3.05); });
  m.part('beams', () => beams(-0.2, 1.8, 5, 2.68, 0.1));
  m.part('windows', () => { pane(0.15, 2.1, 0.62, 2.5, 0.1); pane(1.05, 2.1, 1.52, 2.5, 0.1); });
  m.part('walls', () => { m.box({ x: [-2.2, 1.55], y: [0, 1.95], z: [0.1, F], bevel: 0.12, mat: clay }); roofOf(-2.2, 1.55, 0.1, F, 1.95); m.paint({ p: [[1.0, 0.75], [1.45, 0.75], [1.45, 0.4], [1.0, 0.4]].map(([y, z]) => [-2.2, y, z + 0.35]), n: [-1, 0, 0], mat: night }); });
  m.part('beams', () => beams(-1.8, 1.15, 7, 1.56, F));
  m.part('door', () => { m.ext({ pts: [[-0.42, 0], [0.42, 0], [0.42, 1.2], [0.3, 1.34], [-0.3, 1.34], [-0.42, 1.2]], from: F, to: F + 0.05, bevel: 0.015, mat: wood }); m.ext({ pts: rect(-0.32, 0, 0.32, 1.2), from: F + 0.05, to: F + 0.08, bevel: 0.01, mat: blue }); m.lines([[[-0.11, 0.05], [-0.11, 1.15]], [[0.11, 0.05], [0.11, 1.15]]], F + 0.08, 0.02, paint('#0f4a75')); m.ball({ at: [0.22, 0.6, F + 0.11], r: 0.035, mat: paint('#20140c', 0.5) }); });
  m.part('windows', () => { pane(-1.65, 0.62, -0.98, 1.16, F); });
  m.part('ladder', () => { const a = [1.0, 0.02, F + 0.75], b = [1.0, 2.35, F + 0.06], p = (u, s) => [a[0] + s * 0.2 + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]; for (const s of [-1, 1]) m.rod(p(0, s), p(1, s), 0.035, paint('#9a6a3a', 0.12)); for (let i = 1; i < 8; i++) m.rod(p(i / 8, -1.2), p(i / 8, 1.2), 0.026, paint('#b98450', 0.12)); });
  m.part('cactus', () => { const o = { n: 20 }; tube(m, [[-2.55, 0, 1.75], [-2.55, 0.6, 1.75], [-2.55, 1.15, 1.75]], 0.15, green, o); tube(m, [[-2.55, 0.5, 1.78], [-2.86, 0.52, 1.78], [-2.9, 0.62, 1.78], [-2.9, 0.92, 1.78]], 0.085, green, o); tube(m, [[-2.5, 0.62, 1.8], [-2.27, 0.64, 1.8], [-2.22, 0.74, 1.8], [-2.22, 1.0, 1.8]], 0.085, green, o); });
  return m;
}
