/** An old-style street light: a dark iron post with a glowing glass lantern. Metres. */
import { at, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 2.8, 10.5], to: [0, 1.95, 0], fov: 25, size: 950 };
const iron = paint('#2f4a44', 0.45), light = { color: '#ffd76a', glow: 1.3, gloss: 0 }, core = { color: '#fff6d0', glow: 1.8, gloss: 0 };

export function build() {
  const m = new Laid(), box = (list, mat, o = {}) => mesh(m, list.map(([w, y]) => [[-w, y, w], [w, y, w], [w, y, -w], [-w, y, -w]]), { mat, ...o });
  m.part('base', () => { m.box({ x: [-0.36, 0.36], y: [0, 0.14], z: [-0.36, 0.36], bevel: 0.03, mat: iron }); turned(m, [[0.27, 0.14], [0.28, 0.2], [0.2, 0.34], [0.17, 0.62], [0.21, 0.66], [0.21, 0.72], [0.12, 0.78]], { n: 36, mat: iron }); });
  m.part('post', () => { turned(m, [[0.1, 0.76], [0.085, 1.5], [0.07, 2.5], [0.12, 2.54], [0.12, 2.6], [0.06, 2.66], [0.06, 2.74]], { n: 32, mat: iron }); m.rod([-0.36, 2.44, 0], [0.36, 2.44, 0], 0.03, iron); for (const s of [-1, 1]) m.ball({ at: [s * 0.38, 2.44, 0], r: 0.055, mat: iron }); });
  m.part('light', () => { m.ext({ pts: rect(-0.2, -0.2, 0.2, 0.2), axis: 'y', from: 2.72, to: 2.78, bevel: 0.015, mat: iron }); m.ext({ pts: [[-0.2, 2.78], [0.2, 2.78], [0.33, 3.42], [-0.33, 3.42]], from: -0.26, to: 0.26, mat: light }); m.flat(Array.from({ length: 30 }, (_, i) => [0.13 * Math.cos(i / 30 * 6.283), 3.1 + 0.19 * Math.sin(i / 30 * 6.283)]), 0.27, core); });
  m.part('lantern', () => { const z = 0.27; for (const s of [-1, 1]) { m.rod([s * 0.2, 2.76, z], [s * 0.33, 3.44, z], 0.026, iron, { n: 10 }); } m.rod([-0.2, 2.76, -z], [-0.33, 3.44, -z], 0.026, iron, { n: 10 }); m.rod([-0.33, 3.42, z], [0.33, 3.42, z], 0.03, iron, { n: 10 });
    m.ext({ pts: rect(-0.42, -0.38, 0.42, 0.38), axis: 'y', from: 3.42, to: 3.49, bevel: 0.02, mat: iron }); turned(m, [[0.36, 3.49], [0.3, 3.62], [0.16, 3.74], [0.09, 3.78], [0.09, 3.84], [0.04, 3.88], [0.03, 3.98], [0.001, 4.02]], { n: 36, mat: iron }); });
  return m;
}
