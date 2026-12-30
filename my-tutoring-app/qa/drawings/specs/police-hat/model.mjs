/** A police officer's peaked cap: a wide flat crown, a band, a black visor and a badge. Decimetres. */
import { circle, turnY, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';
import { Laid, starOf } from '../../kit/laid.mjs';

export const view = { from: [-2.6, 2.7, 7.6], to: [-0.02, 0.62, 0.2], fov: 25, size: 1000 };
const navy = { color: '#1b3f86', gloss: 0.2 }, band = paint('#101a33', 0.15), black = paint('#10131a', 0.95), gold = { color: '#e3aa2f', metal: 0.8, gloss: 0.8 };

export function build() {
  const m = new Laid(), N = 80;
  // The front of the crown stands up higher than the back.
  const turn = (line, rise) => line.map(([r, y, k = 0]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, q = Math.max(1e-4, r); return [q * Math.cos(a), y + rise * k * (Math.sin(a) * q + 0.4), q * Math.sin(a) * 1.05]; }));
  m.part('visor', () => {
    const grid = Array.from({ length: 15 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const v = i / 14, a = Math.PI / 2 + (j / 40 - 0.5) * 2.5, out = 1.0 + v * 0.62 * Math.max(0, Math.cos((j / 40 - 0.5) * Math.PI)) ** 0.8; return [out * Math.cos(a), 0.2 - 0.36 * v * Math.max(0, Math.cos((j / 40 - 0.5) * Math.PI)) ** 0.6 , out * Math.sin(a) * 1.05]; }));
    mesh(m, grid, { mat: black, ring: false, tag: 'visor' });
    tube(m, grid[14], 0.03, black, { up: [0, 1, 0], n: 10, over: 'visor', tag: 'visor' });
  });
  m.part('band', () => mesh(m, turn([[1.0, 0.12], [1.02, 0.14], [1.02, 0.5], [1.0, 0.56]], 0), { mat: band, over: 'visor', tag: 'band' }));
  m.part('crown', () => mesh(m, turn(smooth([[1.0, 0.5, 0], [1.12, 0.66, 0.4], [1.36, 0.9, 0.9], [1.5, 1.08, 1], [1.5, 1.16, 1], [1.38, 1.22, 1], [0.9, 1.25, 1], [0.4, 1.24, 1], [0.001, 1.24, 1]], 44), 0.17), { mat: navy, over: ['band', 'visor'], tag: 'crown' }));
  m.part('strap', () => { tube(m, Array.from({ length: 33 }, (_, i) => { const a = Math.PI * (0.02 + 0.96 * (i / 32)); return [1.05 * Math.cos(a), 0.24, 1.05 * Math.sin(a) * 1.05]; }), 0.05, gold, { n: 10, up: [0, 1, 0], over: ['band', 'visor'], tag: 'strap' }); for (const s of [-1, 1]) m.ball({ at: [s * 1.03, 0.25, 0.2], r: 0.085, mat: gold, over: ['band', 'strap', 'visor'] }); });
  m.part('badge', () => m.move(turnX(-33).setPosition(0, 0.86, 1.33), () => { m.ext({ pts: [[-0.24, 0.25], [-0.1, 0.22], [0, 0.32], [0.1, 0.22], [0.24, 0.25], [0.27, 0], [0.17, -0.2], [0, -0.32], [-0.17, -0.2], [-0.27, 0]], from: 0, to: 0.06, bevel: 0.025, mat: gold, over: ['crown', 'band', 'visor'], tag: 'badge' }); m.marks([starOf(0, 0, 0.15)], 0.06, paint('#1b3f86', 0.5)); }));
  return m;
}
