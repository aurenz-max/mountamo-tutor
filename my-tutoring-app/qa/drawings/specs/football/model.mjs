/** An American football. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.4, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), T = 32, C = Math.cos(rad(T)), S = Math.sin(rad(T)), br = linear('#8a4320'), dk = linear('#6a2f14'), wh = linear('#e8e6e0'), r = (x) => 0.98 * Math.max(0.001, 1 - (Math.abs(x) / 1.78) ** 1.9) ** 0.72;
  m.move(at(0, 0, 0, T), () => {
    m.part('ball', () => mesh(m, Array.from({ length: 91 }, (_, i) => { const x = -1.779 + (i / 90) * 3.558; return Array.from({ length: 60 }, (_, j) => { const a = (j / 60) * 2 * Math.PI; return [x, r(x) * Math.cos(a), r(x) * Math.sin(a)]; }); }), { mat: { color: '#8a4320', gloss: 0.3, skin: ([x, y, z]) => mix(br, dk, 0.4 + 0.4 * Math.sin(x * 40) * Math.sin(y * 40 + z * 13)) } }));
    m.part('stripes', () => { for (const s of [-1, 1]) mesh(m, Array.from({ length: 5 }, (_, i) => { const x = s * (1.0 + i * 0.045); return Array.from({ length: 60 }, (_, j) => { const a = (j / 60) * 2 * Math.PI, q = r(x) * 1.004; return [x, q * Math.cos(a), q * Math.sin(a)]; }); }), { mat: paint('#e8e6e0', 0.3), noShadow: true }); });
    const on = (x, a, k = 1.01) => [x, r(x) * k * Math.cos(rad(a)), r(x) * k * Math.sin(rad(a))], lace = paint('#eeeeea', 0.2);
    m.part('laces', () => { m.hose({ pts: Array.from({ length: 11 }, (_, i) => on(-0.62 + i * 0.124, 38, 1.02)), r: 0.04, mat: lace, noShadow: true }); for (let i = 0; i < 7; i++) m.hose({ pts: [24, 31, 38, 45, 52].map(a => on(-0.54 + i * 0.18, a, 1.03)), r: 0.045, mat: lace, noShadow: true }); });
  });
  return m;
}
