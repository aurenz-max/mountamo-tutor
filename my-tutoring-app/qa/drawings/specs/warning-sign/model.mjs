/** A yellow warning triangle: a pressed metal plate with a black border and an exclamation mark. Metres. */
import { Model, circle, round, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-1.3, 0.9, 6.2], to: [0, 0.22, 0], fov: 24, size: 900 }, ground = false;
const yellow = paint('#f2b80c', 0.45), black = paint('#14171f', 0.35), tri = (k, r) => round(circle(2 * (0.56 - k), 3, 0, 0, Math.PI / 2), r, 8);

export function build() {
  const m = new Model();
  m.move(turnY(-8), () => m.part('sign', () => {
    m.ext({ pts: tri(0, 0.16), from: -0.07, to: 0, bevel: 0.02, mat: yellow, crease: 40 });
    m.paint({ p: tri(0.05, 0.13).map(q => [...q, 0]), n: [0, 0, 1], mat: black });
    m.paint({ p: tri(0.13, 0.08).map(q => [...q, 0]), n: [0, 0, 1], mat: yellow });
    m.paint({ p: [...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (i / 12); return [0.095 * Math.cos(a), 0.4 + 0.095 * Math.sin(a), 0]; }), [-0.045, -0.06, 0], [0.045, -0.06, 0]], n: [0, 0, 1], mat: black });
    m.paint({ p: circle(0.075, 28, 0, -0.21).map(q => [...q, 0]), n: [0, 0, 1], mat: black });
  }));
  return m;
}
