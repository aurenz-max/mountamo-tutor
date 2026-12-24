/** One cucumber. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube, linear, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 2.2, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), a = linear('#1f5f24'), b = linear('#5fa544'), bump = [], rnd = dice(8), mid = (x) => 0.1 * Math.cos(x * 0.75), R = (x) => 0.55 * Math.max(0.002, 1 - (Math.abs(x) / 2.05) ** 6) ** 0.5 * (1 - 0.04 * x);
  m.move(at(0, 0, 0, 30), () => {
    m.part('cucumber', () => mesh(m, Array.from({ length: 81 }, (_, i) => { const x = -2.049 + (i / 80) * 4.098; return Array.from({ length: 60 }, (_, j) => { const q = (j / 60) * 2 * Math.PI, r = R(x) * (1 + 0.012 * Math.sin(9 * q)); return [x, mid(x) + r * Math.cos(q), r * Math.sin(q)]; }); }), { mat: { color: '#2c7a2e', gloss: 0.5, skin: ([X, Y, Z]) => { const c = Math.cos(rad(30)), s = Math.sin(rad(30)), y = -X * s + Y * c, q = Math.atan2(Z, y); return mix(a, b, 0.32 + 0.42 * Math.sin(9 * q)); } } }));
    m.part('bumps', () => { for (let i = 0; i < 46; i++) { const x = -1.75 + 3.5 * rnd(), q = -0.5 + 2.3 * rnd(), r = R(x) * 1.005; m.ball({ at: [x, mid(x) + r * Math.cos(q), r * Math.sin(q)], r: 0.028, mat: paint('#a5cf78', 0.3), noShadow: true }); } });
    m.part('stalk', () => tube(m, [[1.95, 0.05, 0], [2.2, 0.06, 0], [2.4, 0.16, 0]], (t) => 0.1 - 0.02 * t, paint('#7a9a48', 0.2), { n: 14 }));
  });
  return m;
}
