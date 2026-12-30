/** A pair of flip-flops, seen from above the toes. Decimetres. */
import { at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.8, 7.4, 7.2], to: [0, 0.1, 0.05], fov: 24, size: 900 };
const top = paint('#17a2a8', 0.15), side = paint('#e9ecef', 0.2), strap = paint('#f08a1c', 0.45), line = paint('#0f7277');

export function build() {
  const m = new Laid();
  // The toes point away from the child, [x, z] with the inner side at +s.
  const sole = (s, k) => smooth([[0.1, -1.5], [0.42, -1.3], [0.56, -0.85], [0.5, -0.3], [0.36, 0.3], [0.4, 0.95], [0.3, 1.38], [0, 1.52], [-0.32, 1.38], [-0.42, 0.95], [-0.46, 0.3], [-0.54, -0.4], [-0.5, -1.0], [-0.26, -1.42]], 72, true).map(([x, z]) => [s * x * k, -z * (1 - (1 - k) * 0.5)]);
  for (const s of [-1, 1]) m.move(turnY(s * -7).setPosition(s * 0.72, 0, s * 0.1), () => {
    m.part('sole', () => { m.ext({ pts: sole(-s, 1), axis: 'y', from: 0, to: 0.17, bevel: 0.03, mat: side, crease: 60 }); m.ext({ pts: sole(-s, 1), axis: 'y', from: 0.17, to: 0.27, bevel: 0.035, mat: top, crease: 60 }); for (let i = 0; i < 9; i++) { const z = -1.05 + i * 0.27, w = 0.3 - 0.06 * Math.abs(i - 4) / 4; m.paint({ p: [[-w, 0.27, z], [0, 0.27, z - 0.06], [w, 0.27, z]], n: [0, 1, 0], mat: line, width: 0.025, curve: true, opacity: 0.6 }); } });
    m.part('strap', () => { for (const q of [-1, 1]) tube(m, smooth([[-s * -0.02, 0.3, -0.85], [q * 0.13, 0.5, -0.66], [q * 0.33, 0.55, -0.25], [q * 0.44, 0.25, 0.28]], 24), (u) => 0.07 + 0.05 * Math.sin(Math.PI * u), strap, { n: 16, flat: 0.55, up: [0, 1, 0] }); m.ball({ at: [0, 0.36, -0.84], r: 0.1, mat: strap }); });
  });
  return m;
}
