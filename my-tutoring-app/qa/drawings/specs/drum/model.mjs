/** A marching drum with a red shell, white skins, wooden hoops and white cords, and two sticks that play it. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { dice, through } from '../../kit/parts.mjs';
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

/** Two skins with air between them. */
function inside(m) {
  const rnd = dice(5);
  m.part('low skin', () => m.ext({ pts: circle(R - 0.03, 64), axis: 'y', from: 0.04, to: 0.07, bevel: 0.01, mat: skin, tag: 'low' }));
  m.part('air', () => { for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 1.08 * Math.sqrt((i + 0.5) / 70); m.ball({ at: [r * Math.cos(a), 0.24 + 1.05 * rnd(), r * Math.sin(a)], r: 0.05, mat: cord, over: 'low', noShadow: true }); } });
}

export const views = {
  topics: ['a drum', 'drums'],
  whole: { says: 'A drum goes boom when you hit it.' },
  parts: {
    says: 'Hit the skin with the sticks. The cords pull the skin tight.',
    shows: [
      { name: 'Sticks', hue: 'orange', of: ['sticks'], tells: 'They hit the drum.', at: [0.73, 1.96, 0.89] },
      { name: 'Skin', hue: 'amber', of: ['skin'], tells: 'It shakes and makes the sound.', at: [-0.17, 1.47, -0.02] },
      { name: 'Hoops', hue: 'purple', of: ['hoops'], tells: 'They hold the skin on.', at: [0.05, 0.87, -0.03] },
      { name: 'Cords', hue: 'cyan', of: ['cords'], tells: 'They pull the skin tight.', at: [0.97, 0.92, 0.81] },
      { name: 'Shell', hue: 'blue', of: ['shell'], tells: 'It is the round, hollow body.', at: [-0.13, -0.12, 0.31] },
    ],
  },
  inside: {
    says: 'A drum is hollow. The stick shakes the top skin, the skin shakes the air, and the air shakes the bottom skin. Boom!',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Top skin', hue: 'amber', of: ['skin'], tells: 'It shakes when you hit it.', at: [-0.17, 1.47, -0.02] },
      { name: 'Air', hue: 'cyan', of: ['air'], tells: 'It shakes and makes the boom loud.', at: [-0.18, 0.36, 0.12] },
      { name: 'Bottom skin', hue: 'purple', of: ['low skin'], tells: 'It shakes too.', at: [-0.26, -0.19, 0.04] },
      { name: 'Sticks', hue: 'orange', of: ['sticks'], tells: 'They hit the drum.', at: [-1.43, 2.04, 0.38] },
    ],
  },
};
