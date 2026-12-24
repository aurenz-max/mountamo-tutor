/** A straw sun hat with a red ribbon, resting on its brim. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { linear, mesh, mix, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-2.4, 3.6, 7.6], to: [0, 0.5, 0], fov: 25, size: 1000 };
const straw = linear('#d9ad5e'), dark = linear('#a87632'), red = linear('#b3121f');

export function build() {
  const m = new Model(), N = 72;
  // Head sizes: a crown about 1.7 across and 1.1 high, a brim of about 0.75.
  const turn = (line, wave) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => {
    const a = (j / N) * 2 * Math.PI, out = Math.max(0, (r - 0.95) / 0.8), k = wave ? out * out * (0.1 * Math.sin(2 * a + 0.5) + 0.05 * Math.sin(3 * a + 1)) : 0;
    return [r * 1.0 * Math.cos(a), y + k, r * 1.12 * Math.sin(a) * 0.92];
  }));
  const weave = (p) => { const a = Math.atan2(p[2], p[0]), r = Math.hypot(p[0], p[2]), row = Math.sin((p[1] > 0.34 ? p[1] * 60 : r * 60)), s = 0.5 + 0.5 * Math.sin(a * 60 + (row > 0 ? 0 : Math.PI)); return mix(straw, dark, 0.12 + 0.3 * s * Math.abs(row) + 0.22 * (row < -0.7)); };
  const mat = { color: '#d9ad5e', gloss: 0.18, skin: weave };
  m.part('brim', () => mesh(m, turn(smooth([[1.74, 0.13], [1.76, 0.16], [1.7, 0.185], [1.4, 0.2], [1.12, 0.22], [0.93, 0.27], [0.88, 0.36]], 26), true), { mat, tag: 'brim' }));
  m.part('crown', () => mesh(m, turn(smooth([[0.87, 0.3], [0.85, 0.7], [0.8, 1.05], [0.7, 1.24], [0.5, 1.33], [0.25, 1.35], [0.001, 1.345]], 34)), { mat, over: 'brim', tag: 'crown' }));
  m.part('ribbon', () => mesh(m, turn(smooth([[0.872, 0.33], [0.893, 0.36], [0.888, 0.46], [0.88, 0.58], [0.862, 0.61]], 8)), { mat: { color: '#b3121f', gloss: 0.5, skin: (p) => mix(red, [0, 0, 0], 0.12 + 0.12 * Math.sin(p[1] * 130)) }, over: 'crown' }));
  return m;
}

export const views = {
  topics: ['sun hat', 'sun hats', 'straw hat', 'straw hats'],
  whole: { says: 'A sun hat keeps the sun off your face.' },
  parts: {
    says: 'The crown sits on your head. The wide brim makes shade.',
    shows: [
      { name: 'Crown', hue: 'blue', of: ['crown'], tells: 'It sits on top of your head.', at: [0.1, 0.9, 0.11] },
      { name: 'Ribbon', hue: 'pink', of: ['ribbon'], tells: 'It goes round to look nice.', at: [0.07, 0.14, 0.16] },
      { name: 'Brim', hue: 'amber', of: ['brim'], tells: 'It is wide and makes shade.', at: [-1.24, 0.04, -0.32] },
    ],
  },
};
