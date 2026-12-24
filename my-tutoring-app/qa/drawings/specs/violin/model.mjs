/** A violin and bow. */
import { at, circle, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), wood = paint('#a5501c', 0.7), dk = paint('#2a2430', 0.5), half = [[0, 0.62], [0.42, 0.58], [0.66, 0.25], [0.6, -0.05], [0.42, -0.3], [0.42, -0.62], [0.66, -0.85], [0.86, -1.3], [0.72, -1.8], [0.35, -2.02], [0, -2.05]], o = [...smooth(half, 40), ...smooth(half, 40).slice(1, -1).map(([x, y]) => [-x, y]).reverse()];
  m.part('bow', () => m.move(at(1.15, 0.0, -0.3, -6), () => { tube(m, smooth([[0, -2.1, 0], [-0.06, 0, 0], [0, 2.1, 0]], 16), 0.045, paint('#6b3414', 0.5), { n: 12 }); m.hose({ pts: [[0.16, -1.8, 0], [0.16, 1.98, 0]], r: 0.03, mat: paint('#e8e4d8', 0.2) }); m.ext({ pts: round([[-0.02, 2.12], [0.2, 2.02], [0.18, 1.9], [0, 1.9]], 0.03), from: -0.04, to: 0.04, mat: paint('#6b3414', 0.5) }); m.box({ x: [0, 0.2], y: [-2.02, -1.75], z: [-0.05, 0.05], bevel: 0.02, mat: dk }); }));
  m.move(at(-0.2, 0.1, 0, 12), () => {
    m.part('body', () => { m.ext({ pts: o, from: -0.22, to: 0.14, bevel: 0.07, mat: wood, crease: 50 }); const inner = o.map(([x, y]) => [x * 0.9, -0.72 + (y + 0.72) * 0.94]); m.lines([[...inner, inner[0]]], 0.14, 0.022, paint('#5a2608')); for (const s of [-1, 1]) m.lines([smooth([[s * 0.26, -0.45], [s * 0.36, -0.52], [s * 0.3, -0.72], [s * 0.36, -0.95], [s * 0.44, -0.98], [s * 0.46, -0.9]], 14)], 0.14, 0.05, dk); });
    m.part('neck', () => { m.box({ x: [-0.12, 0.12], y: [0.5, 2.0], z: [0.02, 0.14], bevel: 0.02, mat: wood }); m.ext({ pts: [[-0.17, -0.35], [0.17, -0.35], [0.12, 1.95], [-0.12, 1.95]], from: 0.14, to: 0.22, bevel: 0.02, mat: dk }); m.box({ x: [-0.13, 0.13], y: [1.95, 2.4], z: [-0.02, 0.14], bevel: 0.03, mat: wood }); m.ext({ pts: circle(0.19, 32, 0, 2.48), from: -0.06, to: 0.18, bevel: 0.05, mat: wood }); for (const [s, y] of [[-1, 2.06], [1, 2.14], [-1, 2.24], [1, 2.32]]) m.rod([s * 0.12, y, 0.06], [s * 0.36, y, 0.06], 0.055, dk, { n: 14 }); });
    m.part('strings', () => { m.ext({ pts: [[-0.17, -1.35], [0.17, -1.35], [0.09, -1.95], [-0.09, -1.95]], from: 0.14, to: 0.22, bevel: 0.03, mat: dk }); m.box({ x: [-0.27, 0.27], y: [-0.86, -0.79], z: [0.14, 0.34], bevel: 0.02, mat: paint('#d9ad6a', 0.3) }); for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5; m.hose({ pts: [[u * 0.12, -1.36, 0.23], [u * 0.17, -0.82, 0.35], [u * 0.08, 1.97, 0.24]], r: 0.012, mat: paint('#e6eaf0', 0.6), noShadow: true }); } m.ext({ pts: ellipse(-0.4, -1.85, 0.27, 0.17, 30), from: 0.14, to: 0.26, bevel: 0.05, mat: dk }); });
  });
  return m;
}
