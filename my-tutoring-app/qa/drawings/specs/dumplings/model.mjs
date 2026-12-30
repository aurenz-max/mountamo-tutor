/** Three folded dumplings with pinched edges. Centimetres divided by three. */
import { at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, turned, linear, mix } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.4, 4.6, 8.4], to: [0, 0.6, 0.05], fov: 25, size: 900 };
const dough = linear('#ead9b0'), brown = linear('#c08a3e');

export function build() {
  const m = new Laid();
  m.part('plate', () => turned(m, smooth([[0.001, 0], [1.0, 0], [1.4, 0.1], [2.25, 0.36], [2.27, 0.42], [2.18, 0.42], [1.4, 0.2], [0.001, 0.16]], 30), { n: 84, mat: { color: '#2a68b4', gloss: 0.8 } }));
  // A half moon: flat below, round in front, with a wavy pinched edge along the top.
  const one = (x, z, deg) => m.move(turnY(deg).setPosition(x, 0.18, z), () => m.part('dumpling', () => {
    const I = 56, L = 1.12, H = (u) => 0.86 * Math.sqrt(Math.max(0, 1 - u * u)) ** 0.9, W = (u) => 0.52 * Math.sqrt(Math.max(0, 1 - u * u));
    mesh(m, Array.from({ length: I + 1 }, (_, i) => { const u = -Math.cos((i / I) * Math.PI) * 0.999, h = H(u), w = W(u), bend = 0.28 * u * u, f = 0.045 * Math.sin(i * 1.45); return smooth([[-0.9, 0], [-1, 0.25], [-0.62, 0.68], [-0.12, 0.9], [-0.06, 1.12], [0.06, 1.12], [0.14, 0.9], [0.72, 0.66], [1.08, 0.25], [0.95, 0]], 30).map(([q, y]) => { const e = Math.max(0, y - 0.55) / 0.55; return [L * u, Math.max(0, h * y), bend * -0.6 + q * w + f * e + (e > 0 ? 0.03 * e : 0)]; }); }), { mat: { color: '#ead9b0', gloss: 0.35, skin: ([, y]) => mix(brown, dough, Math.min(1, 0.25 + (y - 0.16) * 2.6)) } });
    for (let k = 0; k < 9; k++) { const u = -0.72 + k * 0.18, h = H(u), w = W(u); m.hose({ pts: [[L * u, h * 1.08, -0.17 * u * u + 0.09], [L * (u + 0.015), h * 0.88, -0.17 * u * u + 0.2 * w + 0.07], [L * (u + 0.05), h * 0.62, -0.17 * u * u + 0.8 * w + 0.03]], r: 0.022, mat: paint('#c9a765', 0.1), noShadow: true }); }
  }));
  one(-0.62, -0.72, 12); one(0.85, -0.42, -18); one(-0.1, 0.72, 4);
  return m;
}
