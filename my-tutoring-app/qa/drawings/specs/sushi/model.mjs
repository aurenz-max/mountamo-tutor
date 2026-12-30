/** Sushi on a wooden board: a slice of salmon and a prawn-pink tuna on rice, and two seaweed rolls. Centimetres divided by three. */
import { circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion, linear, mesh, mix, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.2, 4.6, 8.6], to: [0, 0.55, 0], fov: 25, size: 900 };
const wood = paint('#8d5a2c', 0.3), rice = paint('#e6e4dc', 0.12), grain = paint('#f4f2ec', 0.3), sea = paint('#10261c', 0.35);

export function build() {
  const m = new Laid(), rnd = dice(3);
  m.part('board', () => { for (const x of [-1.4, 1.4]) m.box({ x: [x - 0.15, x + 0.15], y: [0, 0.2], z: [-0.95, 0.95], bevel: 0.03, mat: paint('#6b4220', 0.25) }); m.box({ x: [-2.15, 2.15], y: [0.2, 0.36], z: [-1.2, 1.25], bevel: 0.05, mat: wood }); });
  const roll = (x, z, core) => {
    m.part('rolls', () => { m.lathe({ line: [[0.5, 0.36], [0.52, 0.4], [0.52, 1.0], [0.49, 1.04]].map(([r, y]) => [r, y]), n: 48, mat: sea }); });
  };
  const put = (x, z, fn) => m.move(new (m.stack[0].constructor)().makeTranslation(x, 0, z), fn);
  for (const [x, z, c] of [[1.25, -0.42, '#f07a2c'], [1.35, 0.68, '#4a9a3c']]) put(x, z, () => m.part('rolls', () => {
    m.lathe({ line: [[0.52, 0.36], [0.54, 0.4], [0.54, 0.98], [0.5, 1.02]], n: 48, mat: sea }); m.ext({ pts: circle(0.47, 40), axis: 'y', from: 1.0, to: 1.05, bevel: 0.02, mat: rice, crease: 60 });
    for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = 0.24 + 0.2 * rnd(); m.hose({ pts: [[r * Math.cos(a), 1.06, r * Math.sin(a)], [r * Math.cos(a) + 0.06 * Math.cos(a * 3), 1.06, r * Math.sin(a) + 0.06 * Math.sin(a * 3)]], r: 0.028, mat: grain, noShadow: true }); }
    m.ext({ pts: circle(0.19, 28), axis: 'y', from: 1.05, to: 1.1, bevel: 0.03, mat: paint(c, 0.4), crease: 60 });
  }));
  const nigiri = (z, a, b) => { m.part('rice', () => { cushion(m, { x: [-1.72, 0.32], y: [0.36, 0.86], z: [z - 0.4, z + 0.4], sq: 4, edge: 2.6, mat: rice }); for (let i = 0; i < 24; i++) { const x = -1.6 + 1.8 * rnd(), y = 0.44 + 0.25 * rnd(); m.hose({ pts: [[x, y, z + 0.41], [x + 0.06, y + 0.04 * (rnd() - 0.5), z + 0.41]], r: 0.03, mat: grain, noShadow: true }); } });
    m.part('fish', () => { const c = linear(a), d = linear(b); mesh(m, Array.from({ length: 41 }, (_, i) => { const u = i / 40, x = -1.95 + 2.5 * u, y = 0.98 + 0.1 * Math.sin(Math.PI * u) - 0.4 * Math.abs(2 * u - 1) ** 5, k = Math.sqrt(Math.max(0.001, 1 - Math.abs(2 * u - 1) ** 8)); return Array.from({ length: 28 }, (_, j) => { const w = (j / 28) * 6.2832, cz = Math.sign(Math.cos(w)) * Math.abs(Math.cos(w)) ** 0.7; return [x, y + 0.11 * k * Math.sin(w) - 0.13 * cz * cz, z + 0.47 * k * cz]; }); }), { mat: { color: a, gloss: 0.6, skin: ([x, , q]) => (Math.sin(x * 11 + (q - z) * 5) > 0.72 ? d : c) } }); }); };
  nigiri(-0.5, '#f0703a', '#f7c4a4'); nigiri(0.6, '#c32638', '#e06a74');
  return m;
}
