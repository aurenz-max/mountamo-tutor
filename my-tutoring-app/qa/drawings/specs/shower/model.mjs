/** A shower head on its pipe. */
import { at, circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: -1.2, side: 1.6 }), ground = false;

export function build() {
  const m = new Laid(), rnd = dice(6), water = { color: '#3aa3e0', gloss: 0.8, glow: 0.12 };
  m.part('wall', () => m.move(at(1.6, 1.55, 0, 90), () => m.lathe({ line: [[0.34, 0], [0.34, 0.06], [0.16, 0.14]], n: 36, mat: M.chrome })));
  m.part('pipe', () => tube(m, smooth([[1.55, 1.55, 0], [0.9, 1.75, 0], [0.15, 1.75, 0], [-0.25, 1.5, 0], [-0.4, 1.15, 0]], 26), 0.12, M.chrome, { n: 18 }));
  m.move(at(-0.42, 1.15, 0, -14), () => {
    m.part('head', () => { m.ball({ at: [0, -0.02, 0], r: 0.18, mat: M.chrome }); m.lathe({ line: [[1.0, -0.62], [1.02, -0.56], [0.95, -0.48], [0.4, -0.26], [0.2, -0.1], [0.14, 0]], n: 60, mat: M.steel }); });
    m.part('water', () => { for (let i = 0; i < 34; i++) { const a = i * 2.39996, r = 0.85 * Math.sqrt((i + 0.5) / 34), x = r * Math.cos(a), z = r * Math.sin(a), k = 1.45; let y = -0.75 - 0.3 * rnd(); while (y > -3.0) { const L = 0.22 + 0.2 * rnd(), q = (v) => 1 + (k - 1) * ((-0.62 - v) / 2.4); m.hose({ pts: [[x * q(y), y, z * q(y)], [x * q(y - L), y - L, z * q(y - L)]], r: 0.032, mat: water, noShadow: true }); y -= L + 0.14 + 0.12 * rnd(); } } });
    m.part('face', () => { m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, -1, 0]), p: circle(0.98, 60).map(([x, z]) => m.point([x, -0.625, z])) }], mat: paint('#3a4657', 0.4) }); });
  });
  return m;
}
