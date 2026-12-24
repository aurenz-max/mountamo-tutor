/** A steel gear. */
import { circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 1.4 }), ground = false;

export function build() {
  const m = new Laid(), st = { color: '#93a1b4', metal: 0.9, gloss: 0.6 }, n = 12, o = Array.from({ length: n }, (_, i) => { const a = (i * 360) / n; return [[-9, 1.38], [-5.5, 1.75], [5.5, 1.75], [9, 1.38]].map(([d, r]) => [r * Math.cos(rad(a + d)), r * Math.sin(rad(a + d))]); }).flat();
  m.part('gear', () => { m.ext({ pts: o, holes: [circle(0.42, 48).reverse()], from: -0.28, to: 0.14, bevel: 0.05, mat: st }); m.ext({ pts: circle(1.12, 72), holes: [circle(0.42, 48).reverse()], from: 0.14, to: 0.145, mat: { color: '#66758a', metal: 0.8, gloss: 0.5 }, crease: 60 }); for (let i = 0; i < 6; i++) { const a = rad(i * 60 + 30); m.flat(circle(0.17, 28, 0.82 * Math.cos(a), 0.82 * Math.sin(a)), 0.147, paint('#0e1524', 0.05)); } m.ext({ pts: circle(0.62, 48), holes: [circle(0.42, 48).reverse()], from: 0.145, to: 0.3, bevel: 0.05, mat: st, crease: 60 }); });
  return m;
}
