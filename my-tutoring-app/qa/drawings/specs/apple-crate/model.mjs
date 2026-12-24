/** A slatted wooden crate, full. Decimetres. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, turned, linear } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.2, 4.8, 8.6], to: [0, 0.8, 0], fov: 23, size: 950 };

export function build() {
  const m = new Laid(), wood = [paint('#c18a4a', 0.12), paint('#b27a3c', 0.12)], X = 1.8, Z = 1.1;
  const slats = (f) => { for (let i = 0; i < 3; i++) f(0.08 + i * 0.44, 0.08 + i * 0.44 + 0.36, wood[i % 2]); };
  m.part('crate', () => { m.box({ x: [-X, X], y: [0, 0.08], z: [-Z, Z], mat: wood[1] }); slats((a, b, w) => m.box({ x: [-X, X], y: [a, b], z: [-Z, -Z + 0.08], bevel: 0.01, mat: w })); slats((a, b, w) => m.box({ x: [X - 0.08, X], y: [a, b], z: [-Z + 0.08, Z - 0.08], bevel: 0.01, mat: w })); });
  const line = smooth([[0.1, 0.03], [0.2, 0], [0.4, 0.13], [0.51, 0.46], [0.44, 0.76], [0.34, 0.84], [0.22, 0.855], [0.12, 0.81], [0.001, 0.71]], 18), red = linear('#b0121b'), gold = linear('#d58a2a');
  const apple = (x, y, z, k, tilt) => m.move(at(x, y, z, tilt), () => { turned(m, line.map(([r, h]) => [r * k, h * k]), { n: 36, mat: { color: '#b0121b', gloss: 0.7 } }); m.hose({ pts: [[0, 0.7 * k, 0], [0.02, 0.9 * k, 0], [0.07, 1.02 * k, 0]], r: 0.022, mat: paint('#5b3a1e', 0.2) }); });
  m.part('apples', () => { const rnd = dice(3); for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) apple(-1.26 + c * 0.84, 0.72 + 0.06 * rnd(), -0.66 + r * 0.66, 0.86, (rnd() - 0.5) * 30); for (const [x, z] of [[-0.8, -0.25], [0.1, -0.35], [0.85, -0.1], [-0.35, 0.35], [0.5, 0.42]]) apple(x, 1.2, z, 0.86, (rnd() - 0.5) * 30); });
  m.part('crate', () => { slats((a, b, w) => m.box({ x: [-X, -X + 0.08], y: [a, b], z: [-Z + 0.08, Z - 0.08], bevel: 0.01, mat: w })); slats((a, b, w) => m.box({ x: [-X, X], y: [a, b], z: [Z - 0.08, Z], bevel: 0.01, mat: w })); for (const x of [-X + 0.14, X - 0.14]) m.box({ x: [x - 0.14, x + 0.14], y: [0, 1.36], z: [Z, Z + 0.07], bevel: 0.015, mat: wood[1] }); for (const x of [-X + 0.14, X - 0.14]) for (let i = 0; i < 3; i++) m.marks([circle(0.03, 10, x, 0.26 + i * 0.44)], Z + 0.07, M.steel); });
  return m;
}
