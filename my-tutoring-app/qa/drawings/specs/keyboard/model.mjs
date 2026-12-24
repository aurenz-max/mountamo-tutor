/** A computer keyboard. */
import { paint } from '../../kit/materials.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-2.4, 7, 9], to: [0, 0, 0], fov: 20, size: 1000 };

export function build() {
  const m = new Laid(), body = paint('#3b4659', 0.35), key = paint('#dfe4ea', 0.3), dark = paint('#8fa0b6', 0.3), X = 2.6, Z = 0.95, row = (z, w, mats) => { let x = -X + 0.13; const free = 2 * X - 0.26, sum = w.reduce((a, b) => a + b, 0); w.forEach((q, i) => { const l = (q / sum) * free; m.box({ x: [x + 0.02, x + l - 0.02], y: [0.2, 0.32], z: [z - 0.14, z + 0.14], bevel: 0.035, mat: mats?.(i) ?? key }); x += l; }); };
  m.part('case', () => m.box({ x: [-X, X], y: [0, 0.22], z: [-Z, Z], bevel: 0.06, mat: body }));
  m.part('keys', () => { const ends = (n) => (i) => (i === 0 || i === n - 1 ? dark : undefined); row(-0.66, Array(14).fill(1), (i) => (i === 0 ? paint('#d8423a', 0.35) : i % 5 === 0 ? undefined : dark)); row(-0.33, [...Array(13).fill(1), 1.9], ends(14)); row(0, [1.5, ...Array(12).fill(1), 1.4], ends(14)); row(0.33, [1.9, ...Array(11).fill(1), 2], ends(13)); row(0.66, [1.4, 1.2, 1.2, 6.4, 1.2, 1.2, 1.4], (i) => (i === 3 ? undefined : dark)); });
  return m;
}
