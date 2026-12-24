/** A desk tray with written pages in it, and an arrow that shows papers going in. */
import { turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.8, 6.2, 9], to: [0, 1.05, 0.1], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), dark = paint('#2c3a52', 0.4), inside = paint('#46587a', 0.2), W = 1.75, D = 1.25, H = 0.55, ink = paint('#7c8aa0');
  m.part('tray', () => { m.box({ x: [-W, W], y: [0, 0.1], z: [-D, D], mat: inside }); m.box({ x: [-W, W], y: [0.1, H], z: [-D, -D + 0.1], bevel: 0.02, mat: inside }); for (const s of [-1, 1]) m.box({ x: [s > 0 ? W - 0.1 : -W, s > 0 ? W : -W + 0.1], y: [0.1, H], z: [-D + 0.1, D], bevel: 0.02, mat: s > 0 ? inside : dark }); });
  m.part('papers', () => { for (let i = 0; i < 4; i++) m.move(turnY([2, -3, 4, 0][i]), () => { const y = 0.12 + i * 0.07; m.box({ x: [-W + 0.24, W - 0.24], y: [y, y + 0.04], z: [-D + 0.2, D + 0.12], mat: paint(i % 2 ? '#cfd7e2' : '#eceff3', 0.1) }); if (i === 3) for (let k = 0; k < 8; k++) m.paint({ p: [[-1.25, y + 0.04, -0.8 + k * 0.25], [k % 3 === 2 ? 0.5 : 1.25, y + 0.04, -0.8 + k * 0.25]], n: [0, 1, 0], mat: ink, width: 0.055 }); }); });
  m.part('arrow', () => m.ext({ pts: [[0, 0.5], [0.66, 1.2], [0.29, 1.2], [0.29, 2.4], [-0.29, 2.4], [-0.29, 1.2], [-0.66, 1.2]], from: -0.12, to: 0.12, bevel: 0.05, mat: paint('#1f7ad0', 0.6) }));
  m.part('front', () => { for (const s of [-1, 1]) m.box({ x: [s > 0 ? 0.95 : -W, s > 0 ? W : -0.95], y: [0, H], z: [D, D + 0.1], r: 0.05, bevel: 0.02, mat: paint('#38496a', 0.45) }); });
  return m;
}
