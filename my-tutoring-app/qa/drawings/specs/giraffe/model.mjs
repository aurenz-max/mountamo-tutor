/** A giraffe walking to the left: the legs on one side move almost together. Drawn at about half life size (5 m tall), as legs.mjs asks. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  cloven: true, stride: 0.8, hoof: 0.95, down: 0.64, order: { LH: 0, LF: 0.12, RH: 0.5, RF: 0.62 },
  fore: { blade: [-0.27, 1.62], point: [-0.5, 1.33], elbow: [-0.33, 1.14], bones: [0.57, 0.39], toe: -0.4, wide: 0.14, z: 0.1, flesh: 0.92, bone: 0.9 },
  hind: { hip: [0.42, 1.36], bones: [0.4, 0.46, 0.44], toe: 0.42, wide: 0.14, z: 0.11, flesh: 0.85, bone: 0.88 },
};
export function build(t = 0) {
  const b = new Body(), dy = 0.014 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.08)), Y = (l) => l.map((p) => [p[0], p[1] + dy, ...p.slice(2)]);
  b.dy = dy;
  b.tube('trunk', Y([[-0.56, 1.4, 0, 0.14, 0.11], [-0.46, 1.41, 0, 0.27, 0.17], [-0.28, 1.42, 0, 0.335, 0.215], [-0.05, 1.41, 0, 0.32, 0.24], [0.18, 1.4, 0, 0.29, 0.235], [0.38, 1.4, 0, 0.26, 0.21], [0.54, 1.39, 0, 0.2, 0.165], [0.63, 1.38, 0, 0.11, 0.1]]), { k: 0.06, steps: 12 });
  b.tube('trunk', Y([[-0.42, 1.68, 0, 0.12, 0.08], [-0.2, 1.68, 0, 0.1, 0.08], [0.1, 1.6, 0, 0.09, 0.09]]), { k: 0.12 });
  const sw = 0.022 * nod, poll = [-1.05 - sw * 1.2, 2.74 + dy - sw * 0.5];
  b.tube('neck', [[-0.38, 1.45 + dy, 0, 0.27, 0.15], [-0.52, 1.72 + dy, 0, 0.205, 0.115], [-0.68 - sw * 0.3, 2.06 + dy, 0, 0.148, 0.09], [-0.85 - sw * 0.7, 2.4 + dy, 0, 0.115, 0.077], [poll[0] + 0.03, poll[1] - 0.06, 0, 0.09, 0.068]], { k: 0.07, steps: 12 });
  b.tube('mane', [[-0.27, 1.79 + dy, 0, 0.035, 0.016], [-0.44 - sw * 0.2, 2.0 + dy, 0, 0.045, 0.018], [-0.64 - sw * 0.5, 2.36 + dy, 0, 0.045, 0.018], [-0.86 - sw, 2.72 + dy, 0, 0.045, 0.018], [-0.97 - sw, 2.815 + dy, 0, 0.03, 0.016]], { k: 0.01, steps: 8 });
  const H = frame(poll, -(36 + 3 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...q });
  b.H = H;
  T('head', [[-0.02, -0.01, 0, 0.08, 0.075], [0.07, -0.01, 0, 0.098, 0.088], [0.17, -0.03, 0, 0.082, 0.066], [0.29, -0.045, 0, 0.058, 0.048], [0.39, -0.055, 0, 0.052, 0.048], [0.44, -0.062, 0, 0.034, 0.036]], { steps: 7 });
  T('head', [[0.08, -0.085, 0, 0.045, 0.05], [0.26, -0.095, 0, 0.028, 0.032], [0.4, -0.1, 0, 0.022, 0.03]], { k: 0.03 });
  T('head', [[0.13, 0.055, 0, 0.035, 0.032]], { k: 0.05 });
  for (const s of [1, -1]) {
    b.tube('horn', [[...H(0.0, 0.05, s * 0.035), 0.027, 0.027], [...H(-0.03, 0.14, s * 0.045), 0.021, 0.021], [...H(-0.05, 0.195, s * 0.05), 0.028, 0.028]], { k: 0.02 });
    b.eye('eye', b.outside(H(0.12, 0.014, s * 0.05), [-0.15, 0.1, s * 0.98], -0.012), 0.026);
    T('lid', [[0.09, 0.022, s * 0.077, 0.009, 0.012], [0.12, 0.042, s * 0.079, 0.01, 0.014], [0.15, 0.028, s * 0.07, 0.008, 0.01]], { k: 0.012 });
    T('nostril', [[0.415, -0.032, s * 0.03, 0.009, 0.014]], { k: 0.005, cut: true });
    T('mouth', [[0.3, -0.083, s * 0.045, 0.003, 0.012], [0.44, -0.083, s * 0.02, 0.003, 0.012]], { k: 0.004, cut: true });
    const flap = 0.02 * Math.sin(TAU * t + s);
    b.loft('ear', Array.from({ length: 11 }, (_, i) => { const q = i / 10, w = 0.05 * Math.sin(Math.PI * (0.13 + 0.85 * q)) ** 0.8 + 0.002; return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.3 * c : c); return H(-0.03 - 0.06 * q + deep * 0.85, 0.03 + 0.02 * q + flap * q + w * Math.sin(a), s * (0.07 + 0.17 * q) + deep * 0.3 * s); }); }));
  }
  legs(b, t, dy, LEGS);
  const s1 = 0.05 * Math.sin(TAU * t - 0.6), s2 = 0.1 * Math.sin(TAU * t - 1.6);
  b.tube('tail', Y([[0.6, 1.5, 0, 0.04, 0.04], [0.7, 1.42, s1 * 0.2, 0.026, 0.026], [0.745, 1.15, s1, 0.018, 0.018], [0.74, 0.96, s1 + s2 * 0.3, 0.015, 0.015]]), { k: 0.04, steps: 7 });
  for (let i = 0; i < 12; i++) { const a = i * 2.4, k = 0.01 + 0.0014 * i, z = s1 + s2 * 0.3; b.lock('brush', [[0.74 + Math.cos(a) * k * 0.4, 1.0 + dy, z + Math.sin(a) * k * 0.4], [0.74 + Math.cos(a) * k * 1.6, 0.85 + dy, z + s2 * 0.3 + Math.sin(a) * k * 1.6], [0.73 + Math.cos(a) * k, 0.6 + 0.012 * (i % 5) + dy, z + s2 * 0.6 + Math.sin(a) * k]], 0.016, { flat: 0.6, n: 8, face: [0.2, 0, 1], tip: 0.08 }); }
  return b;
}

// Patches: each spot belongs to its nearest seed, and the pale lines run halfway between seeds.
const SEEDS = []; { let r = 7; const next = () => (r = (r * 16807) % 2147483647) / 2147483647; for (let y = 0.3, row = 0; y < 3; y += y > 1.75 ? 0.115 : 0.15, row++) for (let x = -1.3; x < 0.9; x += y > 1.75 ? 0.125 : 0.165) SEEDS.push([x + (row % 2) * 0.075 + (next() - 0.5) * 0.075, y + (next() - 0.5) * 0.07]); }
export const mats = { cream: { color: '#c2a576', gloss: 0.22 }, patch: { color: '#78431f', gloss: 0.24 }, dark: { color: '#2a1d17', gloss: 0.3 }, hoof: { color: '#3a2e26', gloss: 0.45 }, eye: { color: '#120b08', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'brush') return 'dark';
  if (name === 'mane') return ['patch', 0.85 + 0.2 * Math.sin((p[0] - p[1]) * 230)];
  if (name.endsWith('hoof')) return ['hoof', 0.85 + 0.2 * u];
  if (name === 'mouth' || name === 'nostril') return ['dark', 0.6];
  if (name === 'horn') return u > 0.72 ? 'dark' : ['cream', 0.85];
  if (name === 'ear') return ['cream', u > 0.85 ? 0.6 : 1.05];
  const y = p[1] - body.dy, x = p[0] + 0.06 * p[2];
  if (name === 'head' || name === 'lid') { const o = body.H(0.38, -0.05), d = Math.hypot(p[0] - o[0], p[1] - o[1]), e = Math.min(...body.eyes.map((q) => Math.hypot(p[0] - q.at[0], p[1] - q.at[1]))); return ['cream', (1 - 0.4 * ease(clamp((0.13 - d) / 0.1))) * (1 - 0.5 * ease(clamp((0.05 - e) / 0.025)))]; }
  if (name === 'tail' || y < 0.62) return ['cream', 1.05];
  let a = 9, b = 9; for (const [sx, sy] of SEEDS) { const d = Math.hypot(sx - x, sy - y); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  const edge = b - a - 0.007 * Math.sin(x * 90 + y * 40) * Math.sin(y * 80), wide = 0.026 + 0.05 * ease(clamp((1.0 - y) / 0.35)) + (/trunk/.test(name) ? 0.05 * ease(clamp((1.2 - y) / 0.1)) : 0);
  return edge < wide ? ['cream', 1.05] : ['patch', 0.95 + 0.35 * clamp(edge / 0.1) - 0.2];
}
export const creature = { view: { from: [-5.4, 2.7, 10.4], to: [-0.16, 1.45, 0], fov: 18, size: 1000 }, motion: { seconds: 1.6, frames: 20 }, still: 0.36, step: 0.055, fill: 0.2, build, mats, paint, base: 'cream', cell: 0.0112 };
export { views } from './views.mjs';
