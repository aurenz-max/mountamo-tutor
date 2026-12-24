/** A motor scooter. Metres divided by 0.6; it faces left. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-5, 3.2, 9], to: [0, 1.0, 0], fov: 24, size: 1000 };

export function build() {
  const m = new Laid(), red = paint('#c42530', 0.8), cream = paint('#e6dfcc', 0.5), black = paint('#232a37', 0.35);
  const tyre = (x) => m.part('wheels', () => { m.ext({ pts: circle(0.44, 52, x, 0.44), from: -0.13, to: 0.13, bevel: 0.05, mat: M.rubber, crease: 60 }); m.ext({ pts: circle(0.25, 40, x, 0.44), from: 0.13, to: 0.16, bevel: 0.02, mat: M.chrome, crease: 60 }); m.ext({ pts: circle(0.08, 24, x, 0.44), from: 0.16, to: 0.21, bevel: 0.02, mat: M.steel }); });
  tyre(1.15);
  m.part('stand', () => m.rod([0.1, 0.42, 0.1], [0.22, 0.02, 0.3], 0.035, M.steel, { n: 10 }));
  tyre(-1.3);
  m.part('fork', () => m.rod([-1.3, 0.46, 0.18], [-1.08, 1.1, 0.1], 0.05, M.chrome, { n: 12 }));
  m.part('mudguard', () => m.ext({ pts: [...arc(-1.3, 0.44, 0.56, 20, 165, 16), ...arc(-1.3, 0.44, 0.47, 165, 20, 16)], from: -0.18, to: 0.18, bevel: 0.03, mat: red, crease: 50 }));
  m.part('floor', () => m.ext({ pts: round([[-0.85, 0.36], [0.55, 0.36], [0.55, 0.52], [-0.78, 0.52]], 0.05), from: -0.3, to: 0.3, bevel: 0.03, mat: black }));
  m.part('body', () => { m.ext({ pts: round([[0.35, 0.42], [0.8, 0.5], [1.05, 0.9], [1.75, 0.98], [1.68, 1.25], [0.35, 1.3], [0.28, 0.9]], [0.05, 0.2, 0.2, 0.1, 0.15, 0.1, 0.1]), from: -0.28, to: 0.28, bevel: 0.1, mat: red }); m.ext({ pts: round(rect(1.68, 1.02, 1.8, 1.16), 0.03), from: -0.12, to: 0.12, bevel: 0.03, mat: { color: '#e0342a', glow: 0.5, gloss: 0.7 } }); });
  m.part('seat', () => m.ext({ pts: round([[0.25, 1.28], [1.68, 1.24], [1.72, 1.44], [1.2, 1.5], [0.75, 1.42], [0.3, 1.45]], 0.09), from: -0.24, to: 0.24, bevel: 0.08, mat: paint('#6b3d1e', 0.35) }));
  m.part('shield', () => m.ext({ pts: round([[-0.95, 0.4], [-0.78, 0.4], [-0.72, 1.55], [-0.92, 1.62], [-1.12, 1.0]], [0.05, 0.05, 0.1, 0.1, 0.1]), from: -0.36, to: 0.36, bevel: 0.07, mat: red }));
  m.part('handlebars', () => { m.rod([-0.84, 1.5, 0], [-0.76, 1.85, 0], 0.07, M.steel, { n: 14 }); m.rod([-0.7, 1.9, -0.52], [-0.7, 1.9, 0.52], 0.04, M.chrome, { n: 12 }); m.ext({ pts: round([[-1.02, 1.68], [-0.66, 1.68], [-0.64, 1.98], [-0.95, 2.0]], 0.1), from: -0.17, to: 0.17, bevel: 0.05, mat: red }); m.rod([-1.0, 1.85, 0], [-1.08, 1.84, 0], 0.14, M.lamp, { n: 30, bevel: 0.03 }); m.rod([-0.7, 1.9, 0.32], [-0.68, 1.9, 0.6], 0.062, black, { n: 14, bevel: 0.02 }); m.rod([-0.78, 1.95, 0.24], [-0.86, 2.3, 0.4], 0.018, M.chrome, { n: 8 }); m.move(at(-0.86, 2.36, 0.42), () => m.ext({ pts: circle(0.12, 28), from: -0.02, to: 0.03, bevel: 0.015, mat: M.chrome })); });
  return m;
}
