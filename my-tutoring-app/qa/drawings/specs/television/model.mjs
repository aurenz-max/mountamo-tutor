/** An old television set. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(1.4, { up: 0.8, side: 1.5 });

export function build() {
  const m = new Laid(), wood = paint('#a35c28', 0.4), dark = paint('#2a3140', 0.4);
  m.part('legs', () => { for (const x of [-1.2, 1.2]) for (const z of [-0.5, 0.4]) m.rod([x, 0.4, z], [x * 1.12, 0, z], 0.07, paint('#5e3214', 0.3), { n: 14 }); });
  m.part('antenna', () => { m.move(at(0, 2.72, -0.2), () => m.lathe({ line: arc(0, 0, 0.26, 0, 90, 8).map(([r, y]) => [Math.max(0, r), y * 0.7]), n: 32, mat: dark })); for (const s of [-1, 1]) { m.rod([0, 2.85, -0.2], [s * 0.95, 3.85, -0.2], 0.03, M.chrome, { n: 10 }); m.ball({ at: [s * 0.95, 3.87, -0.2], r: 0.07, mat: M.chrome }); } });
  m.part('case', () => m.box({ x: [-1.75, 1.75], y: [0.38, 2.75], z: [-0.7, 0.5], r: 0.24, bevel: 0.08, mat: wood }));
  m.part('screen', () => { m.ext({ pts: round(rect(-1.55, 0.6, 0.85, 2.53), 0.3), from: 0.5, to: 0.55, bevel: 0.03, mat: dark }); m.ext({ pts: round(rect(-1.4, 0.75, 0.7, 2.38), 0.32), from: 0.55, to: 0.58, bevel: 0.02, mat: { color: '#4aa6d8', glow: 0.35, gloss: 0.7 } }); m.lines([[[-1.18, 1.75], [-1.18, 2.1], [-0.75, 2.15]]], 0.58, 0.08, { color: '#ffffff', glow: 0.6, gloss: 0 }); });
  m.part('knobs', () => { for (const y of [2.2, 1.65]) { m.ext({ pts: circle(0.22, 36, 1.3, y), from: 0.5, to: 0.62, bevel: 0.04, mat: M.chrome }); m.lines([[[1.3, y], [1.3 + 0.1, y + 0.13]]], 0.62, 0.04, dark); } for (let i = 0; i < 5; i++) m.box({ x: [1.05, 1.55], y: [0.68 + i * 0.13, 0.74 + i * 0.13], z: [0.5, 0.53], mat: dark }); });
  return m;
}
