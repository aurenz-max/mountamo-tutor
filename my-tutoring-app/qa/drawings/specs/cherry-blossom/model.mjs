/** A cherry blossom. */
import { paint } from '../../kit/materials.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), a0 = linear('#c8386c'), a1 = linear('#f0a3bd');
  m.part('petals', () => { for (let i = 0; i < 5; i++) petal(m, [0, 0, -0.02 * i], 90 + i * 72, 1.55, 0.72, { color: '#ec94b2', gloss: 0.15, skin: ([x, y]) => mix(a0, a1, Math.hypot(x, y) * 1.15 - 0.1) }, { notch: 0.17, cup: 0.22, lift: 0.3 }); });
  m.part('stamens', () => { for (let i = 0; i < 15; i++) { const a = i * 2.39996, r = 0.34 + 0.2 * (i % 3) / 2, p = [r * Math.cos(a), r * Math.sin(a), 0.42]; m.hose({ pts: [[0, 0, 0.12], p], r: 0.014, mat: paint('#b02a58', 0.2), noShadow: true }); m.ball({ at: p, r: 0.05, mat: paint('#e8b62a', 0.4), noShadow: true }); } m.ball({ at: [0, 0, 0.16], r: 0.13, mat: paint('#a8325c', 0.3) }); });
  return m;
}
