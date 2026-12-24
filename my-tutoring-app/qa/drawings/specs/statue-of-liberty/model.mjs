/** The Statue of Liberty on its stone base. One unit is about 25 metres. */
import { Body } from '../../kit/flesh.mjs';

export function build() {
  const b = new Body(), A = { axis: [1, 0, 0] };
  b.loft('stone', [[0, 0.5], [0.1, 0.5], [0.1, 0.44], [0.16, 0.42], [0.62, 0.34], [0.62, 0.4], [0.72, 0.4]].map(([y, r]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, z], i, l) => { const n = l[(i + 1) % 4]; return Array.from({ length: 6 }, (_, k) => [r * (x + (n[0] - x) * k / 6), y, r * (z + (n[1] - z) * k / 6)]); })), { cap: true });
  // The robe falls in folds to the feet.
  b.tube('robe', [[0, 0.74, 0, 0.23, 0.3], [0, 1.1, 0, 0.2, 0.27], [0, 1.6, 0, 0.17, 0.235], [0, 1.95, 0, 0.16, 0.23], [0, 2.2, 0, 0.135, 0.22], [0, 2.32, 0, 0.1, 0.17]], { ...A, k: 0.05, steps: 9 });
  b.tube('sash', [[0.2, 2.24, 0.03, 0.06, 0.09], [0.05, 1.9, 0.16, 0.05, 0.1], [-0.17, 1.5, 0.12, 0.04, 0.12], [-0.24, 1.25, 0.02, 0.03, 0.08]], { ...A, k: 0.03, steps: 8 });
  b.tube('skin', [[0, 2.3, 0, 0.075, 0.075], [0, 2.46, 0.01, 0.075, 0.075]], { ...A, k: 0.04 });
  b.tube('skin', [[0, 2.5, 0.03, 0.1, 0.09], [0, 2.62, 0.03, 0.125, 0.115], [0, 2.7, 0.02, 0.115, 0.11]], { ...A, k: 0.04 });
  b.tube('hair', [[0, 2.7, -0.03, 0.13, 0.145], [0, 2.56, -0.06, 0.11, 0.135]], { ...A, k: 0.03 });
  for (const s of [-1, 1]) { b.tube('hair', [[s * 0.1, 2.72, 0.05, 0.05, 0.05], [s * 0.125, 2.58, 0.02, 0.04, 0.035], [s * 0.11, 2.46, -0.02, 0.035, 0.03]], { k: 0.02 }); b.tube('dent', [[s * 0.048, 2.625, 0.158, 0.012, 0.024]], { ...A, k: 0.015, cut: true }); }
  b.tube('skin', [[0, 2.65, 0.145, 0.014, 0.012], [0, 2.585, 0.165, 0.018, 0.018]], { k: 0.015 }); b.tube('dent', [[-0.03, 2.535, 0.15, 0.007, 0.007], [0.03, 2.535, 0.15, 0.007, 0.007]], { k: 0.006, cut: true });
  // Her crown has seven rays.
  b.tube('crown', Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (i / 10); return [0.145 * Math.cos(a), 2.73 + 0.02 * Math.sin(a), -0.02 + 0.15 * Math.sin(a), 0.035, 0.03]; }), { k: 0.012, steps: 2 });
  for (let i = 0; i < 7; i++) { const a = Math.PI * (0.03 + 0.94 * i / 6), c = Math.cos(a), s = Math.sin(a); b.lock('ray', [[0.11 * c, 2.75 + 0.05 * s, 0.05], [0.24 * c, 2.75 + 0.2 * s + 0.01, 0.05], [0.4 * c, 2.75 + 0.36 * s + 0.02, 0.05]], 0.026, { flat: 0.8, root: 1, tip: 0.08, n: 8 }); }
  // One arm lifts the torch; the other holds a tablet.
  b.tube('robe', [[-0.17, 2.2, 0, 0.1, 0.1], [-0.31, 2.42, 0, 0.1, 0.1], [-0.36, 2.62, 0.01, 0.1, 0.1]], { k: 0.05 }); b.tube('skin', [[-0.36, 2.6, 0.01, 0.055, 0.055], [-0.41, 2.88, 0.02, 0.045, 0.045], [-0.43, 3.02, 0.03, 0.055, 0.055]], { k: 0.02 });
  b.tube('torch', [[-0.43, 2.92, 0.05, 0.025, 0.025], [-0.44, 3.12, 0.04, 0.03, 0.03]], { k: 0.01 }); b.tube('torch', [[-0.44, 3.12, 0.04, 0.05, 0.05], [-0.44, 3.2, 0.04, 0.1, 0.1]], { k: 0.01 });
  b.tube('flame', [[-0.44, 3.26, 0.04, 0.09, 0.09], [-0.45, 3.4, 0.04, 0.075, 0.075], [-0.43, 3.55, 0.04, 0.012, 0.012]], { k: 0.01 });
  b.tube('robe', [[0.2, 2.18, 0, 0.1, 0.1], [0.3, 1.94, 0.04, 0.1, 0.1], [0.27, 1.8, 0.14, 0.09, 0.09]], { k: 0.05 }); b.tube('skin', [[0.28, 1.78, 0.15, 0.05, 0.05], [0.2, 1.72, 0.24, 0.045, 0.05]], { k: 0.02 });
  b.loft('tablet', [0, 1].map(k => { const c = [0.28, 2.0, 0.17 + k * 0.05], q = (u, v) => [c[0] + u * 0.14 + v * 0.05, c[1] + v * 0.26 - u * 0.02, c[2] - u * 0.05]; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([x, y], i, l) => { const n = l[(i + 1) % 4]; return Array.from({ length: 5 }, (_, j) => q(x + (n[0] - x) * j / 5, y + (n[1] - y) * j / 5)); }); }), { cap: true });
  return b;
}
export const mats = { green: { color: '#4fa58c', gloss: 0.2 }, stone: { color: '#b39c78', gloss: 0.1 }, flame: { color: '#f0a81c', gloss: 0.8 }, tablet: { color: '#6cbda4', gloss: 0.2 } };
export function paint(name, u, up, side, p) {
  if (name === 'stone') return ['stone', Math.sin(p[1] * 62) > 0.92 ? 0.65 : 1];
  if (name === 'flame' || name === 'tablet') return name;
  if (name === 'robe' && p[1] < 2.3) return ['green', 1 - 0.32 * Math.max(0, Math.sin(p[0] * 52 + 2 * Math.sin(p[1] * 3) + p[2] * 8)) ** 2];
  if (name === 'sash') return ['green', 1.12 - 0.25 * Math.max(0, Math.sin((p[0] - p[1] * 0.4) * 75)) ** 2];
  return ['green', name === 'hair' ? 0.85 : name === 'dent' ? 0.55 : name === 'ray' || name === 'crown' ? 1.15 : 1.08];
}
export const creature = { view: { from: [-2.4, 3.1, 12], to: [-0.02, 1.78, 0], fov: 18, size: 950 }, still: 0, step: 0.05, fill: 0.24, build, mats, paint, base: 'green', cell: 0.0125 };
