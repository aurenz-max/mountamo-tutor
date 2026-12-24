/** A bow with an arrow on its string. */
import { at } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), wood = paint('#a35e28', 0.5);
  m.move(at(0, 0, 0, 45), () => {
    const tip = [-0.35, 2.05], limb = smooth([[-0.45, 2.2], [-0.12, 1.95], [0.32, 1.45], [0.72, 0.65], [0.82, 0], [0.72, -0.65], [0.32, -1.45], [-0.12, -1.95], [-0.45, -2.2]], 60);
    m.part('string', () => m.hose({ pts: [[tip[0], tip[1], 0], [-1.05, 0, 0], [tip[0], -tip[1], 0]], r: 0.02, mat: paint('#e6e9ee', 0.2) }));
    m.part('bow', () => { tube(m, limb.map(p => [...p, 0]), (t) => 0.06 + 0.07 * Math.sin(Math.PI * t) ** 1.5, wood, { n: 16 }); tube(m, [[0.79, 0.34, 0], [0.82, 0, 0], [0.79, -0.34, 0]], 0.155, paint('#2c3443', 0.3), { n: 18 }); });
    m.part('arrow', () => { m.rod([-1.05, 0, 0.14], [1.85, 0, 0.14], 0.045, paint('#d9b06a', 0.4), { n: 12 }); m.ext({ pts: [[1.8, -0.17], [2.3, 0], [1.8, 0.17], [1.9, 0]], from: 0.09, to: 0.19, bevel: 0.03, mat: M.chrome }); for (const s of [-1, 1]) m.ext({ pts: [[-0.95, s * 0.03], [-0.4, s * 0.03], [-0.55, s * 0.22], [-1.12, s * 0.22]], from: 0.12, to: 0.16, mat: paint('#c8202c', 0.2) }); });
  });
  return m;
}
