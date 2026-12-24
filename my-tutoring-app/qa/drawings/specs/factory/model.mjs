/** A factory. Metres divided by five. */
import { at, rect, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-5, 4, 14], to: [0, 1.8, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), brick = paint('#a24a30', 0.08), dk = paint('#5f6773', 0.2), roof = paint('#737d8a', 0.25), glass = paint('#5fb0d8', 0.8), D = 1.1, smoke = { color: '#aab4c2', gloss: 0.03 };
  m.part('ground', () => m.box({ x: [-2.6, 2.6], y: [-0.08, 0], z: [-1.4, 1.5], bevel: 0.03, mat: paint('#59626f', 0.05) }));
  m.part('chimneys', () => { for (const [x, h] of [[-1.85, 3.3], [-1.1, 3.0]]) m.move(at(x, 0, -0.7), () => { m.lathe({ line: [[0.27, 0], [0.19, h - 0.1], [0.23, h - 0.08], [0.23, h]], n: 30, mat: brick }); for (const y of [h - 0.55, h - 0.35]) m.lathe({ line: [[0.215, y], [0.21, y + 0.1]], n: 30, mat: paint('#e2e0d8', 0.1) }); }); });
  m.part('smoke', () => { for (const [x, h] of [[-1.85, 3.3], [-1.1, 3.0]]) [[0.04, 0.16, 0.17], [0.2, 0.42, 0.24], [0.48, 0.68, 0.3]].forEach(([dx, dy, r]) => oval(m, [x + dx, h + dy, -0.7], [r * 1.1, r * 0.9, r], smoke, { n: 24, rows: 12 })); });
  m.part('hall', () => { for (let i = 0; i < 3; i++) { const x = -0.6 + i * 1.0; m.ext({ pts: [[x, 0], [x + 1, 0], [x + 1, 1.35], [x, 2.05]], from: -1.2, to: D, mat: brick }); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(unit([0.7, 1, 0])), p: [[x, 2.05, D + 0.05], [x + 1.02, 1.34, D + 0.05], [x + 1.02, 1.34, -1.2], [x, 2.05, -1.2]].map(p => m.point(p)) }], mat: roof }); m.solids.at(-2).paints = []; m.paint({ p: [[x, 1.45, -1.05], [x, 1.45, D - 0.1], [x, 1.95, D - 0.1], [x, 1.95, -1.05]], n: [-1, 0, 0], mat: glass }, m.solids.at(-2)); m.marks([rect(x + 0.2, 0.7, x + 0.8, 1.15)], D, glass, m.solids.at(-2)); m.lines([[[x + 0.5, 0.7], [x + 0.5, 1.15]], [[x + 0.2, 0.92], [x + 0.8, 0.92]]], D, 0.03, dk, m.solids.at(-2)); } });
  m.part('office', () => { m.box({ x: [-2.3, -0.6], y: [0, 1.4], z: [-0.4, D + 0.1], bevel: 0.03, mat: paint('#c4663f', 0.08) }); m.marks([rect(-1.95, 0, -1.2, 0.85)], D + 0.1, dk); for (let i = 1; i < 6; i++) m.lines([[[-1.95, i * 0.15], [-1.2, i * 0.15]]], D + 0.1, 0.02, paint('#9aa5b2')); m.marks([rect(-2.1, 1.0, -0.8, 1.25)], D + 0.1, glass); m.box({ x: [-2.38, -0.55], y: [1.4, 1.5], z: [-0.45, D + 0.16], bevel: 0.02, mat: roof }); });
  return m;
}
