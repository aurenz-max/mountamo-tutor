/** A Suffolk sheep in full wool, with a black face and legs, walking to the left. Drawn at twice life size, as legs.mjs asks. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, legs } from '../../kit/legs.mjs';

const LEGS = {
  stride: 0.52, pastern: 0.08, lift: 0.75, curl: 0.9, cloven: true, hoof: 0.72, down: 0.63,
  fore: { blade: [-0.4, 0.98], point: [-0.54, 0.78], elbow: [-0.42, 0.63], bones: [0.29, 0.23], toe: -0.46, wide: 0.135, z: 0.12, flesh: 0.62, bone: 0.8 },
  hind: { hip: [0.42, 0.86], bones: [0.26, 0.3, 0.25], toe: 0.5, wide: 0.135, z: 0.13, flesh: 0.68, bone: 0.8 },
};
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
const CORE = [[-0.62, 0.95, 0.2, 0.17], [-0.45, 0.91, 0.29, 0.245], [-0.15, 0.885, 0.325, 0.295], [0.15, 0.88, 0.33, 0.305], [0.42, 0.89, 0.31, 0.285], [0.6, 0.9, 0.24, 0.22], [0.69, 0.9, 0.13, 0.13]];

export function build(t = 0) {
  const b = new Body(), dy = 0.012 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), r = seeded(17);
  b.tube('wool', CORE.map(([x, y, h, w]) => [x, y + dy, 0, h, w]), { k: 0.03, steps: 8 });
  const poll = [-0.86 - 0.006 * nod, 1.27 + dy - 0.022 * nod], neck = [[-0.52, 1.02 + dy, 0, 0.23, 0.18], [-0.7, 1.13 + dy - 0.008 * nod, 0, 0.165, 0.14], [poll[0] + 0.05, poll[1] - 0.05, 0, 0.115, 0.1]];
  b.tube('wool', neck, { k: 0.04, steps: 6 });
  // Curls of wool, spread evenly over the back, sides and neck.
  const curl = (x, y, z, s) => b.tube('wool', [[x, y, z, s, s]], { k: 0.016 });
  for (let i = 0; i < 560; i++) {
    const q = (i + 0.5) / 560, x = -0.66 + 1.36 * q, k = CORE.findIndex(c => c[0] > x), a = CORE[Math.max(0, k - 1)] ?? CORE[0], c = k < 0 ? CORE.at(-1) : CORE[Math.max(k, 1)], f = Math.max(0, Math.min(1, (x - a[0]) / (c[0] - a[0] || 1))), m = a.map((v, j) => v + (c[j] - v) * f), g = i * 2.39996 + (r() - 0.5) * 0.6;
    curl(x + 0.05 * (r() - 0.5), m[1] + dy + m[2] * 0.98 * Math.sin(g), m[3] * 0.98 * Math.cos(g), 0.034 + 0.017 * r());
  }
  for (let i = 0; i < 80; i++) { const q = (i + 0.5) / 80 * 1.9, j = Math.min(1, Math.floor(q)), f = q - j, m = neck[j].map((v, n) => v + (neck[j + 1][n] - v) * f), g = i * 2.39996; curl(m[0] + 0.55 * m[3] * Math.sin(g), m[1] + 0.8 * m[3] * Math.sin(g), m[4] * 0.97 * Math.cos(g), 0.036 + 0.018 * r()); }
  const H = frame(poll, -(40 + 3 * nod)), T = (name, st, o) => b.tube(name, st.map(([f, u, z, q, w]) => [...H(f, u, z), q, w]), { k: 0.025, ...o });
  for (const [f, u, z] of [[-0.02, 0.05, 0], [0.02, 0.06, 0.035], [0.02, 0.06, -0.035], [-0.05, 0.03, 0.06], [-0.05, 0.03, -0.06], [0.055, 0.055, 0]]) curl(...H(f, u, z), 0.038);
  T('head', [[0.0, -0.02, 0, 0.085, 0.078], [0.09, -0.035, 0, 0.096, 0.076], [0.19, -0.045, 0, 0.074, 0.056], [0.28, -0.048, 0, 0.058, 0.046], [0.335, -0.05, 0, 0.045, 0.04]], { steps: 7 });
  for (const s of [1, -1]) {
    T('head', [[0.1, -0.085, s * 0.038, 0.055, 0.026]], { k: 0.03 });
    T('nostril', [[0.345, -0.03, s * 0.03, 0.009, 0.012], [0.365, -0.045, s * 0.018, 0.009, 0.01]], { k: 0.005, cut: true });
    T('lid', [[0.09, 0.012, s * 0.062, 0.008, 0.01], [0.115, 0.022, s * 0.062, 0.009, 0.011], [0.145, 0.006, s * 0.056, 0.008, 0.008]], { k: 0.012 });
    b.eye('eye', H(0.117, -0.002, s * 0.0585), 0.0185);
    const flap = 0.02 * Math.sin(2 * TAU * t + s);
    b.loft('ear', Array.from({ length: 10 }, (_, i) => { const q = i / 9, w = 0.044 * Math.sin(Math.PI * (0.14 + 0.84 * q)) ** 0.8 + 0.003; return Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TAU, c = Math.cos(a); return H(0.015 + 0.05 * q + w * Math.sin(a) * 0.9, 0.01 - 0.06 * q * q + flap * q + w * 0.5 * (c > 0 ? -0.2 * c : c), s * (0.062 + 0.165 * q)); }); }));
  }
  T('mouth', [[0.24, -0.082, 0.045, 0.004, 0.012], [0.33, -0.076, 0.03, 0.004, 0.02]], { k: 0.005, cut: true });
  legs(b, t, dy, LEGS);
  for (let i = 0; i < 9; i++) curl(0.72 + 0.03 * Math.sin(i), 0.98 + dy - 0.035 * i, 0.02 * Math.sin(i * 2.4) + 0.012 * Math.sin(TAU * t - i * 0.3), 0.045 - 0.001 * i); // tail
  return b;
}

export const mats = { wool: { color: '#b9ae98', gloss: 0.06 }, face: { color: '#201c1e', gloss: 0.4 }, hoof: { color: '#35302c', gloss: 0.4 }, iris: { color: '#a5792c', gloss: 0.85 }, eye: { color: '#0c0909', gloss: 0.94 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot((p[0] - e.at[0]) * 0.6, (p[1] - e.at[1]) * 1.5) < e.r * 0.62 ? 'eye' : 'iris'; }
  if (name === 'wool' || /shoulder|arm|triceps|thigh|ham/.test(name)) return 'wool';
  if (name.endsWith('hoof')) return ['hoof', 0.8 + 0.3 * u];
  if (name === 'mouth' || name === 'nostril') return ['face', 0.3];
  return 'face';
}
export const creature = { view: { from: [-4.6, 2.0, 8.6], to: [-0.1, 0.7, 0], fov: 14.5, size: 1000 }, motion: { seconds: 0.95, frames: 22 }, still: 0.36, step: 0.05, fill: 0.22, build, mats, paint, base: 'wool', cell: 0.0095 };
export { views } from './views.mjs';
