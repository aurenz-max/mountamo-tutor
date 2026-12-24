/** A croissant lying on the table, its ends to the child. */
import { rad, unit } from '../../kit/solids.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 6.2, 7.6], to: [0, 0.3, 0.1], fov: 24, size: 900 };

export function build() {
  const m = new Laid(), brown = linear('#7e3a0a'), gold = linear('#bf6c1c'), pale = linear('#e2a24e'), N = 150, K = 7;
  const arcAt = (t) => { const a = rad(-28 + 236 * t); return [1.25 * Math.cos(a), -1.1 * Math.sin(a) + 0.35]; };
  m.part('croissant', () => mesh(m, Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [x, z] = arcAt(t), [x1, z1] = arcAt(t + 0.004), d = unit([x1 - x, 0, z1 - z]), side = [-d[2], 0, d[0]], u = Math.abs(t - 0.5) * 2; return Array.from({ length: 40 }, (_, j) => {
    const a = (j / 40) * 2 * Math.PI, w = (t - 0.5) * K * 1.02 + 0.5 - 0.22 * Math.cos(a) * Math.tanh((t - 0.5) * 9), q = t < 0.5 ? 1 - (w - Math.floor(w)) : w - Math.floor(w), step = 1 - 0.3 * (q < 0.84 ? (q / 0.84) ** 1.6 : ((1 - q) / 0.16) ** 0.8), r = 0.68 * Math.max(0.004, 1 - u ** 1.7) ** 0.7 * step + 0.004;
    return [x + side[0] * r * Math.cos(a), Math.max(0, 0.42 * (1 - 0.45 * u) + r * 0.86 * Math.sin(a)), z + side[2] * r * Math.cos(a)]; }); }), { mat: { color: '#c97a26', gloss: 0.4, skin: ([x, y, z]) => { const a = Math.atan2(-(z - 0.35) / 1.1, x / 1.25) * 180 / Math.PI, t = ((a < -90 ? a + 360 : a) + 28) / 236, w = (t - 0.5) * K * 1.02 + 0.5, f = w - Math.floor(w), q = t < 0.5 ? 1 - f : f; return mix(mix(gold, brown, Math.max(0, 1.15 - q * 1.6)), pale, Math.max(0, q - 0.75) * 2.6); } } }));
  return m;
}
