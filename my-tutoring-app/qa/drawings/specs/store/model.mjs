/** A corner store. Metres divided by two. */
import { rect, round, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, arc, written } from '../../kit/laid.mjs';

export const view = { from: [-5, 3.6, 13], to: [0, 1.4, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), wall = paint('#c98a55', 0.1), trim = paint('#e6e8ea', 0.3), D = 1.1, glass = paint('#4aa0c8', 0.9), shelf = ['#d9382f', '#e6b51d', '#3a9a4a', '#2a6fc0', '#e07a1a'];
  m.part('ground', () => m.box({ x: [-2.5, 2.5], y: [0, 0.1], z: [-1.3, 1.75], bevel: 0.03, mat: paint('#7d8794', 0.1) }));
  m.part('walls', () => { m.box({ x: [-2.2, 2.2], y: [0.1, 2.7], z: [-1.2, D], bevel: 0.03, mat: wall }); m.marks([rect(-2.0, 0.35, 0.5, 1.65), rect(0.8, 0.12, 1.75, 1.75)], D, trim);
    m.marks([rect(-1.9, 0.45, 0.4, 1.58)], D, glass); m.marks([rect(0.9, 0.22, 1.65, 1.66)], D, glass);
    for (let r = 0; r < 2; r++) { m.marks([rect(-1.9, 0.5 + r * 0.55, 0.4, 0.54 + r * 0.55)], D, trim); for (let i = 0; i < 11; i++) { const x = -1.8 + i * 0.2, h = 0.24 + 0.1 * ((i * 7 + r) % 3) / 2; m.marks([round(rect(x, 0.54 + r * 0.55, x + 0.15, 0.54 + r * 0.55 + h), 0.03)], D, paint(shelf[(i * 3 + r) % 5], 0.3)); } }
    m.lines([[[-0.75, 0.45], [-0.75, 1.58]], [[1.55, 0.8], [1.55, 1.1]]], D, 0.05, trim); });
  m.part('sign', () => { m.box({ x: [-1.9, 1.9], y: [2.22, 2.95], z: [D, D + 0.12], bevel: 0.03, mat: paint('#1c5fa8', 0.5) }); m.lines(written('STORE', 0, 2.6, 0.4), D + 0.12, 0.085, paint('#f2f4f6', 0.3)); });
  m.part('awning', () => { const n = 12; for (let i = 0; i < n; i++) { const a = -2.2 + (i * 4.4) / n, b = a + 4.4 / n, mat = paint(i % 2 ? '#e9e6de' : '#c4202c', 0.2); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(unit([0, 0.62, 0.45])), p: [[a, 1.75, D + 0.62], [b, 1.75, D + 0.62], [b, 2.2, D + 0.02], [a, 2.2, D + 0.02]].map(p => m.point(p)) }], mat }); m.ext({ pts: [[a, 1.76], [a, 1.62], ...arc((a + b) / 2, 1.62, (b - a) / 2, 180, 360, 10, 0.1), [b, 1.76]], from: D + 0.61, to: D + 0.63, mat }); } });
  return m;
}
