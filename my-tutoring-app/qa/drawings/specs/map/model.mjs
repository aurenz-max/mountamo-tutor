/** A folded paper map of an island with a dotted path to a red cross. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 6.2, 6.4], to: [0, 0.1, 0.05], fov: 27, size: 1000 };

export function build() {
  const m = new Model(), W = 1.7, D = 1.12;
  // Four panels, folded up and down in turn.
  const h = (u) => { const f = ((u + W) / (2 * W)) * 4, k = Math.floor(Math.min(3.999, f)), t = f - k; return 0.05 + 0.3 * (k % 2 ? 1 - t : t); }, on = (u, v, lift = 0) => [u * 0.97, h(u) + lift, -v];
  const sheet = (lift, mat, w, d, o) => { for (let k = 0; k < 4; k++) mesh(m, Array.from({ length: 7 }, (_, i) => Array.from({ length: 9 }, (_, j) => { const u = Math.max(-w, Math.min(w, -W + (k + i / 6) * (W / 2))); return on(u, -d + (2 * d * j) / 8, lift); })), { mat, ring: false, ...o }); };
  m.part('paper', () => { sheet(0, paint('#c08f4a', 0.12), W, D, { tag: 'paper' }); });
  m.part('sea', () => sheet(0.004, paint('#4f9fc4', 0.15), W - 0.17, D - 0.17, { over: 'paper', tag: 'sea' }));
  // A mark that crosses a fold is cut at the fold, so it bends with the paper.
  const cut = (pts, tag, mat, lift, over) => { for (let k = 0; k < 4; k++) { const a = -W + k * (W / 2), b = a + W / 2, clip = (list, x, keep) => list.flatMap((p, i) => { const q = list[(i + 1) % list.length], P = keep(p[0]), Q = keep(q[0]), out = P ? [p] : []; if (P !== Q) out.push([x, p[1] + ((q[1] - p[1]) * (x - p[0])) / (q[0] - p[0])]); return out; }); const s = clip(clip(pts, a, x => x >= a), b, x => x <= b); if (s.length < 3) continue; m.keep({ faces: [1, -1].map(q => { const p = s.map(([u, v]) => on(Math.min(b - 1e-4, Math.max(a + 1e-4, u)), v, lift)), n = [k % 2 ? 0.333 : -0.333, 0.943, 0].map(x => x * q); return { kind: 'cap', p: q > 0 ? p : [...p].reverse(), holes: [], n }; }), mat, over, tag, noShadow: true }); } };
  m.part('land', () => {
    cut(smooth([[-1.25, 0.1], [-1.1, 0.6], [-0.5, 0.72], [0.1, 0.55], [0.6, 0.78], [1.15, 0.6], [1.3, 0.05], [1.0, -0.4], [0.5, -0.5], [0.2, -0.8], [-0.4, -0.72], [-0.7, -0.35], [-1.1, -0.3]], 72, true), 'sand', paint('#d8b566', 0.1), 0.008, ['sea', 'paper']);
    cut(smooth([[-1.08, 0.12], [-0.95, 0.5], [-0.45, 0.58], [0.1, 0.4], [0.62, 0.62], [1.02, 0.48], [1.14, 0.05], [0.9, -0.27], [0.42, -0.36], [0.14, -0.64], [-0.32, -0.58], [-0.6, -0.22], [-0.98, -0.18]], 72, true), 'grass', paint('#4e8f3a', 0.1), 0.012, ['sand', 'sea', 'paper']);
  });
  const all = { over: ['grass', 'sand', 'sea', 'paper'] };
  m.part('hills', () => { for (const [x, y, s] of [[-0.72, 0.2, 0.26], [-0.42, 0.14, 0.2]]) cut([[x - s, y - s * 0.6], [x + s, y - s * 0.6], [x, y + s]], 'hill', paint('#7a5a3a', 0.1), 0.016, all.over); });
  m.part('path', () => { smooth([[-0.75, -0.08], [-0.3, -0.12], [-0.1, -0.4], [0.25, -0.2], [0.4, 0.2], [0.72, 0.3]], 14).slice(0, -1).forEach(([u, v]) => m.ball({ at: on(u, v, 0.02), r: 0.036, mat: paint('#7a1f12', 0.2), ...all, noShadow: true })); });
  m.part('cross', () => { for (const q of [1, -1]) cut([[-0.23, -0.16], [-0.16, -0.23], [0.23, 0.16], [0.16, 0.23]].map(([a, b]) => [0.84 + a * q, 0.3 + b]), 'cross', paint('#c0141f', 0.3), 0.02, all.over); });
  return m;
}
