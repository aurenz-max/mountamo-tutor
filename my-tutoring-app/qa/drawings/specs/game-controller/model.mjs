/** A game controller. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), body = paint('#39445a', 0.45), dk = paint('#161c28', 0.4), half = [[0, 0.85], [0.75, 0.88], [1.35, 0.8], [1.78, 0.35], [2.0, -0.55], [1.85, -1.2], [1.45, -1.25], [1.0, -0.65], [0.55, -0.4], [0, -0.4]], o = smooth([...half.slice(1, -1), ...half.slice(1, -1).map(([x, y]) => [-x, y]).reverse()], 90, true);
  m.part('shoulders', () => { for (const s of [-1, 1]) m.ext({ pts: round(rect(s * 1.1 - 0.45, 0.6, s * 1.1 + 0.45, 1.05), 0.15), from: -0.35, to: -0.05, bevel: 0.05, mat: dk }); });
  m.part('body', () => m.ext({ pts: o, from: -0.4, to: 0.12, bevel: 0.16, mat: body, crease: 60 }));
  m.part('sticks', () => { for (const x of [-0.6, 0.6]) { m.ext({ pts: circle(0.3, 40, x, -0.12), from: 0.12, to: 0.16, bevel: 0.02, mat: dk }); m.ext({ pts: circle(0.21, 36, x, -0.12), from: 0.16, to: 0.34, bevel: 0.05, mat: paint('#54627c', 0.4) }); } });
  m.part('cross', () => { const p = [[-0.1, -0.3], [0.1, -0.3], [0.1, -0.1], [0.3, -0.1], [0.3, 0.1], [0.1, 0.1], [0.1, 0.3], [-0.1, 0.3], [-0.1, 0.1], [-0.3, 0.1], [-0.3, -0.1], [-0.1, -0.1]].map(([x, y]) => [x - 1.2, y + 0.32]); m.ext({ pts: p, from: 0.12, to: 0.24, bevel: 0.03, mat: dk }); });
  m.part('buttons', () => { [[1.2, 0.58, '#e8b62a'], [1.46, 0.32, '#d8323a'], [1.2, 0.06, '#3a8ae0'], [0.94, 0.32, '#e07ab8']].forEach(([x, y, c]) => m.ext({ pts: circle(0.13, 28, x, y), from: 0.12, to: 0.24, bevel: 0.03, mat: paint(c, 0.6) })); for (const x of [-0.25, 0.25]) m.box({ x: [x - 0.1, x + 0.1], y: [0.42, 0.52], z: [0.12, 0.17], bevel: 0.015, mat: dk }); });
  return m;
}
