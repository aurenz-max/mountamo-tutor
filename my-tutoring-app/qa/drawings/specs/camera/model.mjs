/** A camera. */
import { at, circle, round, turnX } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { turned } from '../../kit/shapes.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(1.1, { up: 1, side: 1.6 });

export function build() {
  const m = new Laid(), body = paint('#39434f', 0.35), silver = paint('#c5ccd6', 0.6), D = 0.5;
  m.part('body', () => { m.box({ x: [-1.7, 1.7], y: [0, 1.75], z: [-0.5, D], r: 0.18, bevel: 0.07, mat: body }); m.box({ x: [-1.7, 1.7], y: [1.6, 2.02], z: [-0.48, D - 0.02], r: 0.12, bevel: 0.06, mat: silver }); m.ext({ pts: round([[-0.62, 2.0], [0.62, 2.0], [0.42, 2.45], [-0.42, 2.45]], 0.08), from: -0.35, to: D, bevel: 0.05, mat: silver }); });
  m.part('buttons', () => { m.move(at(-1.2, 2.0, 0), () => { m.lathe({ line: [[0.26, 0], [0.26, 0.12], [0.22, 0.16], [0.001, 0.16]], n: 32, mat: body }); m.lathe({ line: [[0.14, 0.16], [0.14, 0.24], [0.001, 0.25]], n: 28, mat: paint('#c8242c', 0.6) }); }); m.move(at(1.2, 2.0, 0), () => m.lathe({ line: [[0.3, 0], [0.3, 0.18], [0.26, 0.22], [0.001, 0.22]], n: 32, mat: body })); });
  m.part('flash', () => { m.box({ x: [0.98, 1.5], y: [1.68, 1.94], z: [D - 0.02, D + 0.04], bevel: 0.02, mat: { color: '#fff4cf', glow: 0.7, gloss: 0.6 } }); });
  m.part('lens', () => m.move(at(0, 0.95, D).multiply(turnX(90)), () => { m.lathe({ line: [[0.86, 0], [0.86, 0.18], [0.76, 0.22], [0.76, 0.55], [0.7, 0.6]], n: 64, mat: M.dark }); m.lathe({ line: [[0.765, 0.3], [0.79, 0.34], [0.79, 0.46], [0.765, 0.5]], n: 64, mat: silver }); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(0.7, 60).map(([x, z]) => m.point([x, 0.6, z])).reverse() }], mat: paint('#10182a', 0.5), noShadow: true }); turned(m, arc(0, 0, 0.56, 0, 90, 10).map(([r, y]) => [Math.max(0.001, r), 0.6 + y * 0.35]), { n: 48, mat: { color: '#1d4f9c', gloss: 0.95 } }); }));
  m.part('lens', () => m.ext({ pts: ellipse(-0.22, 1.2, 0.13, 0.09, 24), from: D + 0.86, to: D + 0.87, mat: { color: '#e8f6ff', glow: 0.7, gloss: 0 }, noShadow: true }));
  return m;
}
