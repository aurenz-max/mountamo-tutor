/** A green olive with red pepper in its middle. */
import { at, circle, add, cross, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval } from '../../kit/shapes.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), leaf = paint('#5f7f3a', 0.3);
  m.part('leaves', () => { petal(m, [-0.75, 0.8, -0.3], 128, 1.5, 0.2, leaf, { cup: 0.3, full: 0.9 }); petal(m, [-0.7, 0.85, -0.25], 82, 1.5, 0.2, leaf, { cup: 0.3, full: 0.9 }); });
  m.move(at(0, 0, 0, -24), () => {
    m.part('olive', () => oval(m, [0, 0, 0], [1.35, 1.05, 1.05], { color: '#8a9a24', gloss: 0.7 }, { n: 60, rows: 34 }));
    const c = unit([0.62, 0.0, 0.79]), a = unit(cross([0, 1, 0], c)), b = cross(c, a), spot = (r, k, mat) => { const p = [c[0] * 1.35 * k, c[1] * 1.05 * k, c[2] * 1.05 * k]; m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir(c), p: circle(r, 40).map(([x, y]) => m.point(add(add(p, a, x), b, y))) }], mat, noShadow: true }); };
    m.part('pepper', () => { spot(0.4, 1.0, paint('#4f5c12', 0.2)); spot(0.32, 1.01, paint('#d02a1c', 0.7)); });
  });
  return m;
}
