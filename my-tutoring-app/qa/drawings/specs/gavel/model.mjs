/** A judge's gavel over its sounding block. It taps. Decimetres. */
import { at, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 3.2, 8.6], to: [-0.05, 0.95, 0], fov: 26, size: 950 };
const wood = { color: '#8a4a20', gloss: 0.7 }, dark = { color: '#5f2f14', gloss: 0.65 }, brass = { color: '#e3ad3c', metal: 0.8, gloss: 0.8 };

export function build(t) {
  const m = new Laid(), a = t === undefined ? -17 : through(t, [[0, -22], [0.16, 0], [0.24, -5], [0.32, 0], [0.55, 0], [1, -22]]);
  m.part('block', () => { turned(m, [[1.02, 0], [1.06, 0.05], [1.02, 0.14], [0.9, 0.18], [0.88, 0.3], [0.8, 0.36], [0.001, 0.36]].map(([r, y]) => [r, y]), { n: 72, mat: dark }); });
  m.move(at(1.9, 0.98, 0, a), () => m.move(at(-1.9, 0, 0), () => {
    m.part('handle', () => m.move(at(0, 0, 0, -90), () => turned(m, smooth([[0.12, 0.3], [0.11, 0.7], [0.14, 1.1], [0.16, 1.6], [0.13, 2.05], [0.16, 2.2], [0.2, 2.36], [0.14, 2.5], [0.001, 2.54]], 30), { n: 30, mat: wood, tag: 'handle' })));
    m.part('head', () => {
      turned(m, [[0.001, -0.62], [0.46, -0.62], [0.5, -0.58], [0.5, -0.44], [0.44, -0.4], [0.47, -0.36], [0.49, -0.2], [0.5, 0], [0.49, 0.2], [0.47, 0.36], [0.44, 0.4], [0.5, 0.44], [0.5, 0.58], [0.46, 0.62], [0.001, 0.62]], { n: 64, mat: wood, over: 'handle', tag: 'head' });
      turned(m, [[0.505, -0.11], [0.52, -0.1], [0.52, 0.1], [0.505, 0.11]], { n: 64, mat: brass, over: ['handle', 'head'] });
    });
  }));
  return m;
}
export const motion = { seconds: 1.8, frames: 30, build };
