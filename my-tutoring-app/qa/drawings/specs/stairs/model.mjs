/** A flight of stairs with a handrail, going up to the right. Metres. */
import { paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-4.2, 4.4, 9.4], to: [0, 0.98, 0], fov: 25, size: 900 };
const side = paint('#d9dee6', 0.25), tread = paint('#a8672f', 0.35), rail = paint('#7a4520', 0.45), post = paint('#e6eaf0', 0.3);

export function build() {
  const m = new Laid(), N = 6, RUN = 0.52, RISE = 0.3, Z = 0.75, x0 = -(N * RUN) / 2;
  const railing = (z) => { m.part('posts', () => { for (let i = 0; i < N; i++) { const x = x0 + (i + 0.5) * RUN, y = (i + 1) * RISE + 0.05; m.rod([x, y, z], [x, y + 0.8, z], i % (N - 1) ? 0.028 : 0.05, post); } }); m.part('rail', () => m.rod([x0 + 0.06, RISE + 0.72, z], [x0 + (N - 0.12) * RUN, N * RISE + 0.98, z], 0.055, rail)); };
  railing(-Z + 0.08);
  m.part('steps', () => { for (let i = N - 1; i >= 0; i--) { const x = x0 + i * RUN, y = (i + 1) * RISE; m.box({ x: [x, x + RUN], y: [0, y - 0.05], z: [-Z, Z], mat: side }); m.box({ x: [x - 0.05, x + RUN], y: [y - 0.05, y + 0.03], z: [-Z - 0.03, Z + 0.03], bevel: 0.018, mat: tread }); } });
  railing(Z - 0.08);
  return m;
}
