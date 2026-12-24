/** A fishing rod with a reel, a float and a hook. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), a = [1.75, -1.7, 0], p = (t) => [1.75 - 3.0 * t - 0.35 * t ** 3, -1.7 + 3.7 * t - 0.45 * t ** 4, 0];
  m.part('rod', () => tube(m, Array.from({ length: 24 }, (_, i) => p(0.24 + (0.76 * i) / 23)), (t) => 0.065 - 0.045 * t, paint('#c25a1c', 0.6), { n: 14 }));
  m.part('grip', () => { tube(m, [p(0), p(0.12), p(0.26)], 0.13, paint('#c99a5c', 0.08), { n: 20 }); tube(m, [p(0.26), p(0.34)], 0.1, paint('#252b38', 0.5), { n: 18 }); });
  m.part('rings', () => { for (const t of [0.5, 0.68, 0.84, 0.99]) { const q = p(t); m.hose({ pts: [...circle(0.075, 14), [0.075, 0]].map(([x, y]) => [q[0] - 0.07 + x, q[1] - 0.09 + y, 0.02]), r: 0.018, mat: M.chrome, noShadow: true }); } });
  m.part('reel', () => m.move(at(...p(0.31)).multiply(at(-0.24, -0.2, 0.04)), () => { m.ext({ pts: circle(0.33, 44), from: -0.16, to: 0.12, bevel: 0.04, mat: M.steel, crease: 60 }); m.ext({ pts: circle(0.22, 36), from: 0.12, to: 0.16, bevel: 0.02, mat: paint('#1f66b8', 0.6), crease: 60 }); m.rod([0, 0, 0.16], [0, 0, 0.24], 0.05, M.chrome); m.rod([0, 0, 0.24], [-0.32, -0.26, 0.24], 0.035, M.chrome); m.ball({ at: [-0.32, -0.26, 0.3], r: 0.09, mat: paint('#252b38', 0.6) }); }));
  const e = p(1), x = e[0] - 0.07, y = -0.35;
  m.part('line', () => { m.hose({ pts: [0.5, 0.68, 0.84, 0.99].map(t => { const q = p(t); return [q[0] - 0.07, q[1] - 0.09, 0.03]; }), r: 0.012, mat: paint('#cfe6f2', 0.3), noShadow: true }); m.hose({ pts: [[x, e[1] - 0.1, 0.03], [x, -1.35, 0.03]], r: 0.014, mat: paint('#cfe6f2', 0.3), noShadow: true }); });
  m.part('float', () => m.move(at(x, y, 0.03), () => { m.lathe({ line: arc(0, 0, 0.2, -90, 0, 10).map(([r, h]) => [Math.max(0, r), h * 1.2]), n: 32, mat: paint('#e9ebee', 0.5) }); m.lathe({ line: arc(0, 0, 0.2, 0, 90, 10).map(([r, h]) => [Math.max(0, r), h * 1.2]), n: 32, mat: paint('#cc2030', 0.5) }); m.rod([0, 0.22, 0], [0, 0.4, 0], 0.03, paint('#cc2030', 0.5)); }));
  m.part('hook', () => { tube(m, [[x, -1.3, 0.03], [x, -1.6, 0.03], ...arc(x + 0.19, -1.62, 0.19, 180, 375, 18).map(q => [...q, 0.03])], (t) => 0.035 - 0.022 * Math.max(0, t - 0.8) * 5, M.chrome, { n: 10 }); m.hose({ pts: [[x + 0.37, -1.57, 0.03], [x + 0.28, -1.62, 0.03]], r: 0.014, mat: M.chrome }); });
  return m;
}
