/** A yurt: a round lattice wall and a low cone roof covered in white felt, tied with rope, with a painted door. Metres. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, turned } from '../../kit/shapes.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-3, 4.6, 12.5], to: [0, 1.3, 0], fov: 23, size: 1000 };
const felt = paint('#dcd8cc', 0.04), roof = paint('#e6e2d6', 0.04), rope = paint('#8c6a3c', 0.08), blue = paint('#1b5fae', 0.15), gold = paint('#e0a92f', 0.2), red = paint('#b5331f', 0.35), grass = paint('#5b9142', 0.03);

export function build() {
  const m = new Laid(), R = 2.05, T = 1.5, all = (n, r, y) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [r * Math.cos(a), typeof y === 'function' ? y(i) : y, r * Math.sin(a)]; });
  m.part('grass', () => m.ext({ pts: ellipse(0, -0.1, 2.95, 2.6, 80), axis: 'y', from: -0.14, to: 0, bevel: 0.05, mat: grass, crease: 60 }));
  m.part('wall', () => { turned(m, [[R + 0.03, 0], [R + 0.02, 0.3], [R, 0.9], [R, T + 0.06]], { n: 96, mat: felt, tag: 'wall' }); });
  m.part('ropes', () => { for (const y of [0.4, 0.95]) m.hose({ pts: all(80, R + 0.035, y).filter(p => p[2] > 0.1), r: 0.028, mat: rope }); });
  m.part('band', () => { turned(m, [[R + 0.03, 1.2], [R + 0.05, 1.21], [R + 0.05, 1.49], [R + 0.03, 1.5]], { n: 96, mat: blue, tag: 'band' }); m.hose({ pts: all(144, R + 0.07, (i) => 1.35 + 0.075 * (i % 2 ? 1 : -1)).filter(p => p[2] > 0.1), r: 0.02, mat: gold }); });
  m.part('door', () => { const z = R + 0.0; m.box({ x: [-0.55, 0.55], y: [0, 1.62], z: [z - 0.1, z + 0.14], bevel: 0.03, mat: gold }); m.box({ x: [-0.45, 0.45], y: [0.03, 1.5], z: [z + 0.14, z + 0.17], bevel: 0.015, mat: red }); const c = paint('#f0c24a', 0.2), f = z + 0.17; m.lines([[[0, 0.05], [0, 1.48]]], f, 0.03, paint('#5e160c')); for (const s of [-1, 1]) { m.lines([rect(s * 0.225 - 0.15, 0.14, s * 0.225 + 0.15, 0.66).concat([[s * 0.225 - 0.15, 0.14]]), rect(s * 0.225 - 0.15, 0.8, s * 0.225 + 0.15, 1.38).concat([[s * 0.225 - 0.15, 0.8]])], f, 0.025, c); m.marks([circle(0.07, 4, s * 0.225, 0.4), circle(0.07, 4, s * 0.225, 1.09)], f, c); } });
  m.part('roof', () => { turned(m, [[R + 0.02, T - 0.02], [R + 0.13, T], [R + 0.12, T + 0.07], [1.5, 2.02], [0.9, 2.42], [0.42, 2.68], [0.4, 2.72]], { n: 96, mat: roof, tag: 'roof' }); for (let i = 0; i < 14; i++) { const a = ((i + 0.5) / 14) * 2 * Math.PI; if (Math.sin(a) < -0.2) continue; m.hose({ pts: [[R + 0.13, T + 0.08], [1.5, 2.045], [0.9, 2.445], [0.44, 2.7]].map(([r, y]) => [r * Math.cos(a), y, r * Math.sin(a)]), r: 0.02, mat: rope }); } });
  m.part('ring', () => { turned(m, [[0.44, 2.68], [0.46, 2.72], [0.46, 2.84], [0.4, 2.88], [0.001, 2.98]], { n: 48, mat: red }); });
  return m;
}
