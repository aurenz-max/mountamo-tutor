/** A bird's wing held up and open, its feathers in three rows. */
import { rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { petal } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), white = [paint('#e6ebf2', 0.1), paint('#d5dde8', 0.1)], quill = paint('#9fb0c6', 0.1);
  // The leading edge: from the shoulder, up to the bend, then out to the tip.
  const edge = smooth([[-1.45, -1.0, 0], [-1.35, 0.1, 0.05], [-0.85, 1.05, 0.08], [0.0, 1.45, 0.06], [0.85, 1.55, 0]], 60), on = (t) => edge[Math.round(t * 60)];
  const row = (n, from, to, len, wide, z, a0, a1) => { for (let i = 0; i < n; i++) { const u = i / (n - 1), t = to + (from - to) * u, p = on(t), deg = a1 + (a0 - a1) * u, l = len(t); petal(m, [p[0], p[1], z + 0.006 * i], deg, l, wide, white[i % 2], { cup: 0.12, lift: 0.05, full: 0.9, rows: 14, half: 4 }); const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); m.hose({ pts: [0.25, 0.55, 0.88].map(q => [p[0] + c * l * q, p[1] + s * l * q, z + 0.006 * i + 0.05 * Math.sin((q * Math.PI) / 2) + 0.03]), r: 0.012, mat: quill, noShadow: true }); } };
  m.part('long feathers', () => row(13, 0.02, 1, (t) => 1.15 + 1.0 * t, 0.2, -0.05, -58, 8));
  m.part('middle feathers', () => row(12, 0.03, 0.93, (t) => 0.85 + 0.55 * t, 0.17, 0.1, -55, 0));
  m.part('small feathers', () => row(13, 0.02, 0.92, (t) => 0.52 + 0.28 * t, 0.15, 0.24, -52, -8));
  m.part('top', () => tube(m, edge, (t) => 0.17 - 0.09 * t, white[0], { n: 20 }));
  return m;
}
