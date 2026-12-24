/** A pickaxe. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), st = { color: '#93a0b2', metal: 1, gloss: 0.6 };
  m.move(at(0.1, 0.1, 0, 38), () => {
    m.part('handle', () => { tube(m, smooth([[0, -2.35, 0], [0.03, -1, 0], [0, 0.6, 0], [0, 1.75, 0]], 16), (t) => 0.15 - 0.03 * Math.sin(Math.PI * t), paint('#b8743a', 0.4), { n: 22 }); });
    m.part('head', () => { const top = smooth([[-1.75, 0.75], [-1.0, 1.35], [0, 1.6], [1.0, 1.35], [1.75, 0.75]], 28), low = smooth([[1.75, 0.75], [0.95, 1.08], [0.3, 1.2], [-0.3, 1.2], [-0.95, 1.08], [-1.75, 0.75]], 28); m.ext({ pts: [...top, ...low.slice(1, -1)], from: -0.13, to: 0.13, bevel: 0.05, mat: st, crease: 40 }); m.box({ x: [-0.27, 0.27], y: [1.12, 1.68], z: [-0.2, 0.2], r: 0.05, bevel: 0.05, mat: st }); });
  });
  return m;
}
