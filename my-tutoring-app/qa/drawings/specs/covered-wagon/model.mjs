/** A covered wagon: a blue wooden box on spoked wheels under a cloth stretched over hoops. Metres. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';
import { spoked } from '../../kit/everyday.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5.2, 3.2, 10.5], to: [-0.2, 1.35, 0], fov: 25, size: 1000 };
const cloth = paint('#ddd6c4', 0.04), shade = paint('#8f8872', 0.03), blue = paint('#2a5f9e', 0.15), plank = paint('#1a3f6c'), wood = paint('#8a5a2e', 0.12), red = paint('#a3301f', 0.2), tyre = paint('#3c3a3a', 0.35);

export function build() {
  const m = new Laid(), Z = 0.62, L = 1.55, Y0 = 0.95, Y1 = 1.5;
  m.part('wheels', () => { spoked(m, -0.98, 0.5, 0.5, -0.72, { n: 10, rim: tyre, spoke: red, hub: wood }); spoked(m, 1.02, 0.64, 0.64, -0.72, { n: 12, rim: tyre, spoke: red, hub: wood }); });
  m.part('frame', () => { m.rod([-0.98, 0.5, -0.78], [-0.98, 0.5, 0.78], 0.06, wood); m.rod([1.02, 0.64, -0.78], [1.02, 0.64, 0.78], 0.06, wood); m.box({ x: [-1.3, 1.35], y: [0.78, 0.92], z: [-0.12, 0.12], bevel: 0.02, mat: wood }); for (const x of [-0.98, 1.02]) m.box({ x: [x - 0.08, x + 0.08], y: [0.72, Y0], z: [-0.5, 0.5], bevel: 0.02, mat: wood }); m.rod([-1.2, 0.62, 0], [-2.75, 0.42, 0], 0.05, wood); m.rod([-2.62, 0.45, -0.4], [-2.62, 0.45, 0.4], 0.04, wood); });
  const lean = (y) => 0.16 * ((y - Y0) / (Y1 - Y0));
  // The hoops lean out at both ends, so the cloth is longer at the top.
  const hoop = (u, k = 1) => Array.from({ length: 33 }, (_, j) => { const a = Math.PI * (j / 32), y = Y1 - 0.06 + 1.12 * k * Math.sin(a) ** 0.8, x = -L - 0.12 + (2 * L + 0.24) * u + (u - 0.5) * 0.75 * Math.sin(a) ** 1.2 ; return [x, y, 0.72 * k * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8]; });
  m.part('box', () => { m.ext({ pts: [[-L, Y0], [L, Y0], [L + 0.16, Y1], [-L - 0.16, Y1]], from: -Z, to: -Z + 0.06, mat: blue }); });
  m.part('inside', () => mesh(m, [0.02, 0.5, 0.98].map(u => hoop(u, 0.96)), { mat: shade, ring: false }));
  m.part('box', () => { m.ext({ pts: [[-L, Y0], [L, Y0], [L + 0.16, Y1], [-L - 0.16, Y1]], from: -Z + 0.06, to: Z, bevel: 0.02, mat: blue }); m.lines([[[-L - 0.05, 1.13], [L + 0.05, 1.13]], [[-L - 0.11, 1.32], [L + 0.11, 1.32]]], Z, 0.025, plank); for (const x of [-1.05, -0.35, 0.35, 1.05]) m.box({ x: [x - 0.045, x + 0.045], y: [Y0, Y1], z: [Z, Z + 0.05], bevel: 0.012, mat: wood }); m.box({ x: [-2.02, -1.66], y: [1.36, 1.44], z: [-0.55, 0.55], bevel: 0.02, mat: wood }); });
  m.part('cloth', () => { const n = 5; for (let i = 0; i < n; i++) mesh(m, Array.from({ length: 7 }, (_, q) => { const v = q / 6; return hoop((i + v) / n, 1 - 0.045 * Math.sin(Math.PI * v)); }), { mat: cloth, ring: false }); tube(m, hoop(0.0), 0.035, cloth, { n: 10, up: [1, 0, 0] }); });
  m.part('wheels', () => { spoked(m, -0.98, 0.5, 0.5, 0.86, { n: 10, rim: tyre, spoke: red, hub: wood }); spoked(m, 1.02, 0.64, 0.64, 0.86, { n: 12, rim: tyre, spoke: red, hub: wood }); });
  return m;
}
