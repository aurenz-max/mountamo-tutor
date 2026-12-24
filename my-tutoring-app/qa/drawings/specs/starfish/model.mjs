/** A sea star. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, linear, mix } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), W = (a) => { const q = Math.abs((((a * 5) / (2 * Math.PI)) % 1 + 1) % 1 - 0.5) * 2; return 0.62 + 1.2 * q ** 2.3 * (1 - 0.1 * q ** 12); }, or = linear('#e8762a'), dk = linear('#c04e1a');
  m.move(at(0, 0, 0, 98), () => {
    m.part('body', () => mesh(m, Array.from({ length: 18 }, (_, i) => { const t = (i / 17) * Math.PI / 2, k = Math.cos(t); return Array.from({ length: 150 }, (_, j) => { const a = (j / 150) * 2 * Math.PI, r = Math.max(0.001, W(a) * k); return [r * Math.cos(a), r * Math.sin(a), 0.36 * Math.sin(t) ** 0.9]; }); }), { mat: { color: '#e06a24', gloss: 0.2, skin: ([x, y, z]) => mix(dk, or, z / 0.3) } }));
    const bump = (r, a, s) => { const k = Math.min(1, r / W(a)), z = 0.36 * Math.sqrt(1 - k * k); oval(m, [r * Math.cos(a), r * Math.sin(a), z], [s, s, s * 0.8], paint('#f7c078', 0.25), { n: 12, rows: 8 }); };
    m.part('bumps', () => { bump(0.001, 0, 0.075); for (let i = 0; i < 5; i++) { const a = rad(i * 72); for (let k = 1; k <= 6; k++) bump(0.22 * k + 0.06, a, 0.07 - 0.006 * k); for (const s of [-1, 1]) for (const [r, d] of [[0.42, 18], [0.66, 9.5]]) bump(r, a + rad(s * d), 0.04); } });
  });
  return m;
}
