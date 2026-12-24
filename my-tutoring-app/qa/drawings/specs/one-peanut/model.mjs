/** One peanut in its shell. Centimetres. */
import { at, rad } from '../../kit/solids.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 3, side: 1.5 }), ground = false;
const shell = linear('#b98543'), pale = linear('#d9b070'), dark = linear('#8a5a26');
const R = (u) => 0.02 + 0.56 * Math.max(0, Math.sin(Math.PI * u)) ** 0.5 * (1 - 0.34 * Math.exp(-(((u - 0.5) / 0.13) ** 2))) * (u > 0.5 ? 1.05 : 0.92);

export function build() {
  const m = new Laid(), I = 80, N = 72, net = (a, u) => 0.03 * Math.abs(Math.sin(5 * a)) + 0.02 * Math.abs(Math.sin(u * 34 + 0.6 * Math.sin(5 * a)));
  m.move(at(0, 0, 0, 28), () => m.part('shell', () => mesh(m, Array.from({ length: I + 1 }, (_, i) => { const u = i / I; return Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, r = R(u) * (0.97 + net(a, u)); return [(u - 0.5) * 2.9, r * Math.cos(a) + 0.07 * Math.sin(u * 5), r * Math.sin(a)]; }); }), { mat: { color: '#b98543', gloss: 0.1, skin: ([x, y, z]) => { const c = Math.cos(rad(28)), s = Math.sin(rad(28)), u = (x * c + y * s) / 2.9 + 0.5, a = Math.atan2(z, -x * s + y * c), k = Math.abs(Math.sin(5 * a)) * Math.abs(Math.sin(u * 34 + 0.6 * Math.sin(5 * a))); return k < 0.25 ? mix(dark, shell, k * 4) : mix(shell, pale, k * 0.8); } } })));
  return m;
}
