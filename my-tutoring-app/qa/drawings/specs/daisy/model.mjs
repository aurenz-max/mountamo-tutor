/** A daisy on its stem. */
import { at, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), white = paint('#eceef2', 0.15), rnd = dice(3), green = paint('#3d8a35', 0.3);
  m.part('stem', () => tube(m, smooth([[0, 0.5, -0.1], [0.06, -0.8, -0.12], [-0.05, -2.2, -0.1]], 20), 0.075, green, { n: 14 }));
  m.part('leaves', () => { petal(m, [0.02, -1.75, -0.05], 38, 1.15, 0.24, green, { lift: 0.1 }); petal(m, [-0.0, -1.95, -0.05], 146, 0.95, 0.22, green, { lift: 0.1 }); });
  m.part('petals', () => { for (const [n, r, o, z] of [[13, 1.5, 0, 0], [13, 1.38, 14, 0.06]]) for (let i = 0; i < n; i++) petal(m, [0, 0.55, z], o + (i * 360) / n, r * (0.95 + 0.08 * rnd()), 0.2, white, { cup: 0.35, lift: 0.12, full: 0.8 }); });
  m.part('middle', () => { m.move(at(0, 0.55, 0.12).multiply(turnX(90)), () => turned(m, smooth([[0.46, 0], [0.47, 0.08], [0.34, 0.2], [0.001, 0.25]], 14), { n: 48, mat: paint('#dd9a10', 0.1) })); for (let i = 0; i < 70; i++) { const a = i * 2.39996, r = 0.43 * Math.sqrt(i / 70); m.ball({ at: [r * Math.cos(a), 0.55 + r * Math.sin(a), 0.36 - 0.5 * r * r], r: 0.034, mat: paint(i % 2 ? '#f0bc2a' : '#e8a818', 0.1), noShadow: true }); } });
  return m;
}
