/** A soccer goal on grass, with its net. Metres. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.2, 3.2, 11], to: [0, 0.85, -0.2], fov: 25, size: 950 };
const white = paint('#eef1f5', 0.55), net = paint('#b9c4d2', 0.1), grass = paint('#4f9142', 0.03);

export function build() {
  const m = new Laid(), W = 1.9, H = 1.85, B = -1.25, T = -0.55, r = 0.012;
  m.part('grass', () => m.ext({ pts: round(rect(-2.4, -1.0, 2.4, 1.7), 0.5, 10), axis: 'y', from: -0.1, to: 0, bevel: 0.04, mat: grass, crease: 60 }));
  const cord = (...pts) => m.hose({ pts, r, mat: net, noShadow: true });
  m.part('net', () => {
    const n = 18, k = 9; // the back leans out toward the ground
    for (let i = 0; i <= n; i++) { const x = -W + (2 * W * i) / n; cord([x, H, 0], [x, H - 0.05, T / 2], [x, H, T]); cord([x, H, T], [x, H / 2 - 0.04, (T + B) / 2 + 0.05], [x, 0.03, B]); }
    for (let j = 0; j <= k; j++) { const u = j / k, y = H * (1 - u) + 0.03 * u, z = T + (B - T) * u; cord([-W, y, z], [0, y - 0.03, z + 0.03], [W, y, z]); for (const s of [-1, 1]) cord([s * W, y, 0], [s * W, y, z]); }
    for (let q = 1; q < 3; q++) cord([-W, H, (T * q) / 3], [W, H, (T * q) / 3]);
    for (const s of [-1, 1]) for (let q = 1; q < 6; q++) { const z = (B * q) / 6, top = z > T ? H : H * (1 - (z - T) / (B - T)); cord([s * W, 0.02, z], [s * W, top, z]); }
  });
  m.part('frame', () => { for (const s of [-1, 1]) { m.rod([s * W, 0.03, B], [s * W, 0.03, 0], 0.04, white); m.rod([s * W, 0.03, B], [s * W, H, T], 0.035, white); m.rod([s * W, H, T], [s * W, H, 0], 0.035, white); } m.rod([-W, 0.03, B], [W, 0.03, B], 0.04, white); });
  m.part('posts', () => { for (const s of [-1, 1]) m.rod([s * W, 0, 0], [s * W, H + 0.06, 0], 0.065, white); m.rod([-W - 0.06, H, 0], [W + 0.06, H, 0], 0.065, white); });
  return m;
}
