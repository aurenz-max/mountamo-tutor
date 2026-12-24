/** A sprig of mint. */
import { rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.8, side: 0.6 }), ground = false;

export function build() {
  const m = new Laid(), g = ['#3b9440', '#2f8036', '#4fa94c'].map(c => paint(c, 0.3)), stem = paint('#5d8f3a', 0.3), at0 = (t) => [-0.25 + 0.55 * t - 0.12 * Math.sin(t * 5), -1.95 + 3.4 * t, 0];
  m.part('stem', () => tube(m, Array.from({ length: 24 }, (_, i) => at0(i / 23)), (t) => 0.075 - 0.04 * t, stem, { n: 14 }));
  m.part('leaves', () => { [0.2, 0.4, 0.6, 0.78, 0.92].forEach((t, i) => { const p = at0(t), L = 1.35 - 0.95 * t ** 1.5 + 0.1; for (const s of [-1, 1]) { const d = 90 + s * -(62 - 16 * t); petal(m, [p[0], p[1], 0.04 + i * 0.02], d, L, 0.3 * L ** 0.6, g[(i + (s > 0 ? 1 : 0)) % 3], { cup: 0.4, lift: 0.15, full: 0.8 }); const c = Math.cos(rad(d)), q = Math.sin(rad(d)); m.hose({ pts: [0.05, 0.3, 0.6, 0.9].map(u => [p[0] + c * L * u, p[1] + q * L * u, 0.06 + i * 0.02 + 0.15 * Math.sin((u * Math.PI) / 2)]), r: 0.015, mat: paint('#9fd07a', 0.2), noShadow: true }); } }); const p = at0(1); petal(m, [p[0], p[1] - 0.05, 0.16], 84, 0.75, 0.24, g[2], { cup: 0.4, full: 0.8 }); });
  return m;
}
