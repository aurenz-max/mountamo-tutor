/** A marching drum with a red shell, white skins, wooden hoops and white cords, and two sticks that play it. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 4.4, 8.4], to: [0.05, 1.15, 0], fov: 27, size: 1000 };
const red = paint('#bf1622', 0.7), skin = paint('#ece6d8', 0.25), gold = { color: '#d9a441', metal: 0.8, gloss: 0.7 }, cord = paint('#f1eee6', 0.2), wood = paint('#c08a4c', 0.45), R = 1.25, H = 1.5;

export function build(t) {
  const m = new Model(), dish = (r, y0, y1, mat, more) => m.ext({ pts: circle(r, 64), axis: 'y', from: y0, to: y1, mat, ...more });
  m.part('shell', () => dish(R, 0.12, H - 0.12, red, { tag: 'shell' }));
  m.part('hoops', () => { dish(R + 0.07, 0, 0.2, gold, { bevel: 0.03 }); dish(R + 0.07, H - 0.2, H, gold, { bevel: 0.03, over: 'shell', tag: 'hoop' }); });
  m.part('skin', () => dish(R - 0.03, H, H + 0.03, skin, { bevel: 0.015, over: 'hoop', tag: 'skin' }));
  m.part('cords', () => {
    const n = 12;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * 2 * Math.PI, b = ((i + 1) / (n * 2)) * 2 * Math.PI, y = [0.19, H - 0.2], q = R + 0.025;
      if (Math.sin((a + b) / 2) < -0.35) continue; // round the back
      const P = Array.from({ length: 5 }, (_, k) => { const u = k / 4, w = a + (b - a) * u; return [q * Math.cos(w), y[i % 2] + (y[1 - (i % 2)] - y[i % 2]) * u, q * Math.sin(w)]; });
      m.hose({ pts: P, r: 0.028, mat: cord, over: 'shell' });
    }
  });
  // Left, right, left, right: each stick falls fast and springs back.
  const lift = (u) => through(((u % 1) + 1) % 1, [[0, 0], [0.3, 1], [0.62, 1], [1, 0]]);
  for (const s of [-1, 1]) m.part('sticks', () => {
    const up = (motionless(t) ? (s < 0 ? 0.9 : 0.05) : lift(t * 2 + (s < 0 ? 0.5 : 0))) * 0.62;
    const tip = [s * 0.2, H + 0.13 + up * 1.15, 0.1], hand = [s * 1.5, H + 0.72 + up * 0.25, 1.5];
    const d = [0, 1, 2].map(i => hand[i] - tip[i]), p = (k) => tip.map((v, i) => v + d[i] * k);
    tube(m, [0, 0.04, 0.07, 0.1, 0.14, 0.4, 0.7, 1].map(p), (k) => through(k, [[0, 0.06], [0.14, 0.085], [0.43, 0.038], [0.57, 0.045], [1, 0.068]]), wood, { n: 16, up: [0, 1, 0], over: 'skin', tag: s < 0 ? 'left' : 'right' });
  });
  return m;
}
const motionless = (t) => t === undefined;
export const motion = { seconds: 1.1, frames: 24, build };
