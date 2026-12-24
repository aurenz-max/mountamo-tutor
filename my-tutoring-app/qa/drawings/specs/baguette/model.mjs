/** A baguette. Decimetres divided by two. */
import { at, rad } from '../../kit/solids.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 3.2, side: 1.2 }), ground = false;

export function build() {
  const m = new Laid(), crust = linear('#b56a22'), dark = linear('#8a4512'), pale = linear('#ecc988'), L = 4.4, cuts = [-1.55, -0.95, -0.35, 0.25, 0.85, 1.45], C = Math.cos(rad(24)), S = Math.sin(rad(24));
  const near = (x, z) => Math.min(...cuts.map(c => { const d = (x - c) - z * 0.95 * 0.75; return Math.abs(d) / (1 - Math.min(0.96, (z / 0.42) ** 2)) ** 0.5; }));
  m.move(at(0, 0, 0, 24), () => m.part('bread', () => mesh(m, Array.from({ length: 121 }, (_, i) => { const u = i / 120, r = 0.5 * Math.max(0.002, Math.sin(Math.PI * (0.005 + 0.99 * u))) ** 0.38; return Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 2 * Math.PI, x = (u - 0.5) * L, z = r * 1.08 * Math.sin(a), y = r * 0.86 * Math.cos(a), cut = y > 0 ? 0.05 * Math.exp(-((near(x, z) / 0.1) ** 2)) : 0; return [x, y + cut, z]; }); }), { mat: { color: '#b56a22', gloss: 0.25, skin: ([x, y, z]) => { const X = x * C + y * S, Y = -x * S + y * C, d = near(X, z); return Y > -0.05 && d < 0.13 && Math.abs(z) < 0.42 ? mix(pale, crust, (d / 0.13) ** 3) : mix(crust, dark, 0.35 + 0.35 * Math.sin(X * 9 + z * 5) * Math.sin(z * 11) - Y * 0.5); } } })));
  return m;
}
