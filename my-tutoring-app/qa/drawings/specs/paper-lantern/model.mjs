/** A red paper lantern on a cord, glowing, with a tassel. It sways. Decimetres. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, tube, turned } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 0.4, 11], to: [0, 0.12, 0], fov: 24, size: 900 }, ground = false;
const gold = { color: '#e0a62c', metal: 0.6, gloss: 0.7 }, warm = linear('#ff7a2a'), red = linear('#c4121c'), deep = linear('#7d0a12'), thread = paint('#c9222b', 0.1);

export function build(t) {
  const m = new Laid(), s = t === undefined ? 0 : 7 * Math.sin(2 * Math.PI * t), late = t === undefined ? 0 : 10 * Math.sin(2 * Math.PI * (t - 0.12)), K = 18;
  m.move(at(0, 2.35, 0, s), () => m.move(at(0, -2.35, 0), () => {
    m.part('cord', () => m.rod([0, 1.2, 0], [0, 2.35, 0], 0.03, gold));
    // Thin ribs hold the paper out, so it dips a little between them.
    m.part('paper', () => mesh(m, Array.from({ length: 27 }, (_, i) => { const v = (i / 26) * 2 - 1, r = 0.55 + 0.98 * Math.sqrt(Math.max(0, 1 - v * v * 0.98)); return Array.from({ length: 108 }, (_, j) => { const a = (j / 108) * 6.28318, k = 1 - 0.035 * Math.abs(Math.sin((a * K) / 2)) ** 0.5 * 0 - 0.03 * (1 - Math.abs(Math.cos((a * K) / 2))); return [r * k * Math.cos(a), 0.12 + v * 1.02, r * k * Math.sin(a)]; }); }), { mat: { color: '#c4121c', gloss: 0.15, glow: 0.12, skin: ([x, y, z]) => { const d = Math.hypot(x + 0.15, (y - 0.1) * 1.15) / 1.5, rib = Math.abs(Math.cos((Math.atan2(z, x) * K) / 2)) ** 14; return mix(mix(warm, red, Math.min(1, 0.25 + d * 1.05)), deep, 0.55 * rib + Math.max(0, d - 0.8) * 0.8); } } }));
    m.part('ends', () => { turned(m, [[0.62, 1.1], [0.66, 1.12], [0.66, 1.3], [0.6, 1.33], [0.001, 1.33]], { n: 56, mat: gold }); turned(m, [[0.001, -1.1], [0.6, -1.1], [0.66, -1.07], [0.66, -0.9], [0.62, -0.88]], { n: 56, mat: gold }); });
    m.move(at(0, -1.08, 0, late - s), () => m.part('tassel', () => { m.rod([0, 0, 0], [0, -0.3, 0], 0.025, gold); m.ball({ at: [0, -0.34, 0], r: 0.13, mat: gold }); for (let i = 0; i < 9; i++) { const q = (i - 4) / 4; tube(m, [[q * 0.07, -0.44, 0], [q * 0.13, -0.75, 0.03], [q * 0.17, -1.12, 0]], 0.03, thread, { n: 8 }); } turned(m, [[0.12, -0.52], [0.13, -0.5], [0.13, -0.44], [0.1, -0.42]], { n: 24, mat: gold }); }));
  }));
  return m;
}
export const motion = { seconds: 3, frames: 24, build, slip: 4 };
