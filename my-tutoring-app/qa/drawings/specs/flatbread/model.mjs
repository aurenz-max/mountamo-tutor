/** A stack of flatbreads, toasted in spots, on a cloth. Centimetres divided by five. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 5.4, 8], to: [0, 0.42, 0], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), rnd = dice(8), base = linear('#e3bf7c'), edge = linear('#c4863a');
  m.part('board', () => { m.ext({ pts: circle(1.95, 72), axis: 'y', from: 0, to: 0.16, bevel: 0.05, mat: paint('#7d4d26', 0.3), crease: 60 }); m.ext({ pts: round(rect(1.8, -0.26, 2.85, 0.26), 0.2), axis: 'y', from: 0.02, to: 0.14, bevel: 0.04, mat: paint('#7d4d26', 0.3) }); });
  m.part('bread', () => { for (let k = 0; k < 5; k++) { const y = 0.17 + k * 0.17, dx = 0.12 * Math.sin(k * 2.3), dz = 0.1 * Math.cos(k * 1.9), R = 1.56, f = (a) => 1 + 0.03 * Math.sin(3 * a + k) + 0.02 * Math.sin(5 * a + 2 * k), up = (r, a) => 0.05 * Math.sin(2 * a + k) * (r / R) ** 2 + (k === 4 ? 0.05 * Math.cos(r * 4.5 + a) : 0);
    const ring = (r, h) => Array.from({ length: 80 }, (_, j) => { const a = (j / 80) * 6.2832; return [dx + r * f(a) * Math.cos(a), y + h + up(r, a), dz + r * f(a) * Math.sin(a)]; });
    mesh(m, [[R - 0.1, 0], [R, 0.05], [R - 0.01, 0.13], [R - 0.12, 0.18], ...(k === 4 ? [1.2, 0.9, 0.6, 0.3, 0.001].map(r => [r, 0.18]) : [[1.0, 0.18]])].map(q => ring(...q)), { mat: { color: '#e3bf7c', gloss: 0.12, skin: ([x, , z]) => mix(base, edge, Math.max(0, (Math.hypot(x - dx, z - dz) - 1.15) / 0.55)) } }); } });
  m.part('spots', () => { for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 1.32 * Math.sqrt(rnd()), s = 0.05 + 0.13 * rnd(), w = rnd() * 6, x = r * Math.cos(a) + 0.03, z = r * Math.sin(a) + 0.02; m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: Array.from({ length: 16 }, (_, k) => { const b = -(k / 16) * 6.283, q = s * (1 + 0.22 * Math.sin(3 * b + w)); return m.point([x + q * Math.cos(b), 1.1 + 0.05 * Math.cos(r * 4.5 + a) , z + q * 0.9 * Math.sin(b)]); }) }], mat: paint(['#8a4f1e', '#a8672a', '#6f3c15'][i % 3], 0.08), noShadow: true }); } });
  return m;
}
