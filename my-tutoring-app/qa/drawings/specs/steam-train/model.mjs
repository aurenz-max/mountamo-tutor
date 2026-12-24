/** A small steam engine. Metres; it faces left. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { spoked } from '../../kit/everyday.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-9, 5, 15], to: [0, 1.7, 0], fov: 24, size: 1000 };
const red = paint('#bc1f28', 0.7), black = paint('#262c38', 0.6), brass = { color: '#d8a030', metal: 1, gloss: 0.75 }, green = paint('#17603f', 0.65);

export function build() {
  const m = new Laid(), W = 0.85;
  m.part('wheels', () => { for (const x of [0.15, 1.65]) m.ext({ pts: circle(0.62, 40, x, 0.62), from: -W, to: -W + 0.12, mat: black }); for (const x of [-1.95, -1.15]) m.ext({ pts: circle(0.38, 40, x, 0.38), from: -W, to: -W + 0.12, mat: black }); });
  m.part('frame', () => { m.box({ x: [-2.5, 2.5], y: [0.72, 1.02], z: [-0.72, 0.72], bevel: 0.04, mat: black }); });
  m.part('cab', () => {
    m.box({ x: [1.15, 2.5], y: [1.02, 2.2], z: [-0.95, 0.95], bevel: 0.04, mat: red });
    for (const [x, z] of [[2.4, -0.88], [1.24, -0.88], [2.4, 0.88], [1.24, 0.88]]) m.box({ x: [x - 0.08, x + 0.08], y: [2.2, 3.05], z: [z - 0.06, z + 0.06], mat: red });
    m.box({ x: [1.16, 1.24], y: [2.2, 3.05], z: [-0.95, 0.95], bevel: 0.02, mat: red }); m.box({ x: [1.24, 1.32], y: [2.2, 3.05], z: [0.82, 0.95], mat: red });
    for (const z of [-0.6, 0.6]) m.ext({ pts: circle(0.18, 28, -z, 2.68), axis: 'x', from: 1.14, to: 1.16, mat: M.lamp });
    m.ext({ pts: [...arc(0, 2.12, 1.32, 42, 138, 20)], axis: 'x', from: 0.95, to: 2.72, bevel: 0.04, mat: black });
    m.marks([round(rect(1.32, 1.18, 2.34, 2.02), 0.08)], 0.95, paint('#8d1520', 0.5), m.solids.find(s => s.part === 'cab')); m.lines([[...round(rect(1.32, 1.18, 2.34, 2.02), 0.08), [1.4, 1.18]]], 0.95, 0.035, brass, m.solids.find(s => s.part === 'cab'));
  });
  m.part('boiler', () => m.move(at(1.15, 1.78, 0, 90), () => {
    m.lathe({ line: [[0.7, 0], [0.7, 2.62], [0.74, 2.64], [0.74, 3.35], [0.7, 3.42], [0.3, 3.5], [0.001, 3.5]], n: 60, mat: black });
    for (const y of [0.5, 1.35, 2.2]) m.lathe({ line: [[0.715, y], [0.715, y + 0.08]], n: 60, mat: brass });
    m.lathe({ line: [[0.57, 3.44], [0.57, 3.5], [0.5, 3.56], [0.001, 3.58]], n: 48, mat: red });
    m.lathe({ line: [[0.1, 3.58], [0.1, 3.68], [0.001, 3.69]], n: 24, mat: brass });
  }));
  m.part('dome', () => { m.move(at(0.35, 2.38), () => m.lathe({ line: smooth([[0.36, 0], [0.3, 0.12], [0.3, 0.42], [0.22, 0.6], [0.001, 0.66]], 20), n: 40, mat: brass })); });
  m.part('chimney', () => m.move(at(-1.75, 2.38), () => { m.lathe({ line: [[0.32, 0], [0.24, 0.12], [0.24, 0.72], [0.42, 1.1], [0.44, 1.2], [0.34, 1.22]], n: 44, mat: black }); m.lathe({ line: [[0.435, 1.06], [0.455, 1.12], [0.455, 1.2]], n: 44, mat: brass }); }));
  m.part('lamp', () => { m.box({ x: [-2.3, -1.98], y: [2.52, 2.88], z: [-0.18, 0.18], bevel: 0.04, mat: black }); m.rod([-2.3, 2.7, 0], [-2.36, 2.7, 0], 0.15, M.lamp, { n: 28 }); });
  m.part('buffer', () => { m.box({ x: [-2.72, -2.5], y: [0.68, 1.06], z: [-1, 1], bevel: 0.04, mat: red }); for (let i = 0; i < 7; i++) { const z = -0.75 + i * 0.25; m.rod([-2.62, 0.68, z], [-3.25 + Math.abs(z) * 0.55, 0.12, z * 1.1], 0.045, red, { n: 10 }); } m.rod([-3.2, 0.12, -0.15], [-2.75, 0.12, 0.95], 0.06, red, { n: 12 }); m.rod([-3.2, 0.12, 0.1], [-2.75, 0.12, -0.95], 0.06, red, { n: 12 }); });
  m.part('step', () => m.box({ x: [-2.1, 1.15], y: [1.06, 1.14], z: [0.55, 1.0], bevel: 0.02, mat: red }));
  m.part('wheels', () => { for (const x of [-1.95, -1.15]) { m.ext({ pts: circle(0.38, 44, x, 0.38), from: 0.8, to: 0.92, bevel: 0.03, mat: M.steel }); m.ext({ pts: circle(0.29, 40, x, 0.38), from: 0.92, to: 0.94, mat: red }); m.ext({ pts: circle(0.09, 24, x, 0.38), from: 0.94, to: 0.98, mat: M.steel }); } for (const x of [0.15, 1.65]) spoked(m, x, 0.62, 0.62, 0.92, { n: 12, rim: M.steel, spoke: red, hub: red, turn: 8 }); });
  m.part('rods', () => { m.box({ x: [-2.3, -1.45], y: [0.72, 1.06], z: [0.96, 1.2], bevel: 0.05, mat: black }); m.rod([-1.45, 0.88, 1.1], [0.2, 0.42, 1.1], 0.045, M.chrome, { n: 12 }); m.box({ x: [0.05, 1.77], y: [0.33, 0.47], z: [1.04, 1.12], r: 0.06, bevel: 0.02, mat: M.chrome }); for (const x of [0.17, 1.65]) m.ext({ pts: circle(0.07, 20, x, 0.4), from: 1.12, to: 1.17, bevel: 0.015, mat: brass }); });
  return m;
}
