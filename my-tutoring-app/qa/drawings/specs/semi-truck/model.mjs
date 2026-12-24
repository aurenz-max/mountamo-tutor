/** A tractor unit with a trailer. Metres; it faces left. */
import { at, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { wheel, glassDark, chassis } from '../../kit/parts.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-12, 6, 20], to: [0, 1.9, 0], fov: 26, size: 1100 };

export function build() {
  const m = new Laid(), W = 1.22, red = paint('#c0202a', 0.8), dk = paint('#8f1620', 0.6), sil = paint('#d5dae2', 0.5), axles = [-4.95, -2.3, -1.2, 4.0, 5.1];
  for (const x of axles) wheel(m, { x, r: 0.52, z: W, side: -1 });
  chassis(m, -5.4, 0.2, 0.62, 0.92);
  m.part('trailer', () => { m.box({ x: [-1.75, 5.9], y: [1.15, 4.0], z: [-W - 0.06, W + 0.06], bevel: 0.05, mat: sil }); for (let i = 1; i < 14; i++) m.lines([[[-1.75 + i * 0.547, 1.3], [-1.75 + i * 0.547, 3.85]]], W + 0.06, 0.03, paint('#96a1b0')); m.marks([rect(-1.72, 1.2, 5.87, 1.42)], W + 0.06, red); m.box({ x: [2.0, 5.7], y: [0.95, 1.15], z: [-0.6, 1.0], mat: M.frame }); for (const x of [0.9]) m.box({ x: [x - 0.06, x + 0.06], y: [0.1, 1.15], z: [0.7, 0.85], mat: M.steel }); });
  m.part('cab', () => { m.box({ x: [-3.35, -1.95], y: [0.95, 3.55], z: [-W, W], r: 0.12, bevel: 0.07, mat: red }); m.ext({ pts: round([[-3.95, 0.95], [-3.3, 0.95], [-3.3, 3.2], [-3.55, 3.2], [-3.95, 2.35]], [0.02, 0.02, 0.05, 0.1, 0.05]), from: -W, to: W, bevel: 0.06, mat: red });
    m.ext({ pts: round([[-3.8, 2.28], [-3.4, 2.28], [-3.4, 2.98], [-3.55, 2.98]], 0.05), from: W, to: W + 0.02, mat: glassDark }); m.box({ x: [-3.2, -2.55], y: [2.28, 2.98], z: [W, W + 0.02], mat: glassDark }); m.lines([[[-3.38, 1.0], [-3.38, 3.1]], [[-2.48, 1.0], [-2.48, 3.1]]], W, 0.025, M.gap, m.solids.find(s => s.part === 'cab')); m.box({ x: [-3.2, -2.95], y: [1.95, 2.02], z: [W, W + 0.04], mat: M.chrome });
    m.move(at(-3.95, 2.35, 0, Math.atan2(0.85, 0.4) * 180 / Math.PI - 90), () => { m.ext({ pts: round(rect(-1.05, 0.08, 1.05, 0.82), 0.08), axis: 'x', from: -0.08, to: -0.05, mat: glassDark }); }); });
  m.part('hood', () => { m.ext({ pts: round([[-5.45, 1.05], [-3.9, 1.05], [-3.9, 2.3], [-5.3, 2.05], [-5.45, 1.9]], [0.02, 0.02, 0.04, 0.15, 0.05]), from: -0.78, to: 0.78, bevel: 0.07, mat: red }); m.ext({ pts: [...arc(-4.95, 0.52, 0.86, 10, 170, 16), ...arc(-4.95, 0.52, 0.66, 170, 10, 16)], from: 0.55, to: W, bevel: 0.05, mat: red, crease: 50 }); m.box({ x: [-4.25, -2.6], y: [0.55, 1.0], z: [0.8, W], r: 0.1, bevel: 0.04, mat: M.chrome }); });
  m.part('grille', () => { m.box({ x: [-5.55, -5.44], y: [1.08, 1.92], z: [-0.6, 0.6], bevel: 0.03, mat: M.chrome }); for (let i = 0; i < 6; i++) m.box({ x: [-5.57, -5.55], y: [1.16 + i * 0.12, 1.22 + i * 0.12], z: [-0.5, 0.5], mat: M.gap }); m.box({ x: [-5.75, -5.45], y: [0.5, 0.85], z: [-W, W], bevel: 0.05, mat: M.chrome }); for (const z of [-0.95, 0.95]) m.rod([-5.35, 1.22, z], [-5.6, 1.22, z], 0.16, M.lamp, { n: 24, bevel: 0.03 }); });
  m.part('pipe', () => { m.rod([-1.86, 1.0, W - 0.1], [-1.86, 4.3, W - 0.1], 0.085, M.chrome, { n: 16 }); });
  for (const x of axles) wheel(m, { x, r: 0.52, z: W + 0.03, dual: x > -4 });
  return m;
}
