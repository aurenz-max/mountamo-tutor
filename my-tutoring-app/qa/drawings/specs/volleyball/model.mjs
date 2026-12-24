/** A volleyball, with its panels in threes. */
import { turnX, turnY, add, dot, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.6, side: 1.4 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.4, C = [paint('#e8e9ea', 0.35), paint('#1f63c4', 0.35), paint('#e6b51d', 0.35)], faces = [[[1, 0, 0], [0, 1, 0]], [[-1, 0, 0], [0, 1, 0]], [[0, 1, 0], [0, 0, 1]], [[0, -1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]], [[0, 0, -1], [1, 0, 0]]];
  m.move(turnX(24).multiply(turnY(32)), () => m.part('ball', () => {
    m.ball({ at: [0, 0, 0], r: R * 0.97, mat: paint('#39424f', 0.1) });
    for (const [n, u] of faces) { const v = cross(n, u); if (dot(m.dir(n), unit(view.from)) < -0.1) continue;
      for (let k = 0; k < 3; k++) { const a = -1 + (k * 2) / 3 + 0.025, b = a + 2 / 3 - 0.05, on = (s, t, r = R) => { const e = (q) => Math.tan((q * Math.PI) / 4), d = unit(add(add(n, u, e(s) * 1), v, e(t) * 1)); return d.map(c => c * r); };
        mesh(m, Array.from({ length: 19 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const s = -0.965 + (i / 18) * 1.93, q = j / 8, rim = i === 0 || i === 18 || j === 0 || j === 8; return on(s, a + (b - a) * q, rim ? R * 0.965 : R); })), { mat: C[k === 1 ? 0 : k === 0 ? 1 : 2], ring: false }); } }
  }));
  return m;
}
