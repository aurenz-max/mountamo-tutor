/** A brown Alpine goat walking to the left. Drawn at about one and a half times life size, as legs.mjs asks. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  stride: 0.56, pastern: 0.07, lift: 0.75, curl: 0.85, cloven: true, hoof: 0.8, down: 0.62, follow: 1.3,
  fore: { blade: [-0.36, 1.06], point: [-0.56, 0.84], elbow: [-0.4, 0.64], bones: [0.31, 0.225], toe: -0.44, wide: 0.145, z: 0.1, flesh: 0.8, bone: 0.8 },
  hind: { hip: [0.46, 0.93], bones: [0.3, 0.32, 0.27], toe: 0.52, wide: 0.15, z: 0.115, flesh: 0.8, bone: 0.8 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.6, 0.9, 0, 0.13, 0.1], [-0.5, 0.88, 0, 0.23, 0.155], [-0.3, 0.87, 0, 0.29, 0.21], [-0.05, 0.86, 0, 0.31, 0.26], [0.2, 0.88, 0, 0.29, 0.255], [0.42, 0.93, 0, 0.235, 0.2], [0.58, 0.96, 0, 0.18, 0.155], [0.67, 0.98, 0, 0.09, 0.08]]), { k: 0.05, steps: 12 });
  b.tube('trunk', Y([[-0.45, 1.1, 0, 0.06, 0.05], [-0.1, 1.13, 0, 0.04, 0.045], [0.3, 1.135, 0, 0.04, 0.045], [0.6, 1.08, 0, 0.04, 0.045]]), { k: 0.07, steps: 8 });
  const poll = [-0.84, 1.4 + dy - 0.016 * nod], H = frame(poll, -(34 + 3 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...q });
  b.tube('neck', [[-0.46, 0.98 + dy, 0, 0.2, 0.12], [-0.6, 1.1 + dy, 0, 0.145, 0.095], [-0.73, 1.24 + dy - 0.008 * nod, 0, 0.11, 0.08], [poll[0] + 0.04, poll[1] - 0.05, 0, 0.095, 0.078]], { k: 0.06, steps: 10 });
  T('head', [[-0.02, -0.03, 0, 0.082, 0.082], [0.07, -0.03, 0, 0.098, 0.086], [0.17, -0.05, 0, 0.084, 0.068], [0.28, -0.065, 0, 0.062, 0.05], [0.36, -0.072, 0, 0.052, 0.045]], { steps: 7 });
  T('muzzle', [[0.37, -0.06, 0, 0.04, 0.042], [0.4, -0.075, 0, 0.034, 0.036]], { k: 0.02 });
  T('head', [[0.14, -0.12, 0, 0.045, 0.045], [0.34, -0.118, 0, 0.022, 0.032]], { k: 0.025 });
  for (const s of [1, -1]) {
    T('nostril', [[0.4, -0.045, s * 0.026, 0.007, 0.012], [0.42, -0.058, s * 0.02, 0.007, 0.01]], { k: 0.005, cut: true });
    T('lip', [[0.27, -0.1, s * 0.05, 0.0035, 0.012], [0.4, -0.096, s * 0.025, 0.0035, 0.014]], { k: 0.005, cut: true });
    T('head', [[0.07, 0.02, s * 0.06, 0.02, 0.018], [0.12, 0.018, s * 0.06, 0.016, 0.014]], { k: 0.02 });
    b.eye('eye', b.outside(H(0.1, -0.01, s * 0.04), [-0.25, 0, s * 0.97], -0.011), 0.0215);
    const sway = 0.02 * Math.sin(TAU * t);
    b.lock('horn', [H(0.03, 0.05, s * 0.038), H(0.03, 0.17, s * 0.055), H(-0.03, 0.29, s * 0.075), H(-0.14, 0.37, s * 0.1), H(-0.27, 0.39, s * 0.125)], 0.036, { flat: 0.72, n: 30, tip: 0.12, root: 1 });
    b.loft('ear', Array.from({ length: 11 }, (_, i) => { const q = i / 10, w = 0.046 * Math.sin(Math.PI * (0.13 + 0.86 * q)) ** 0.8 + 0.002; return Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TAU, c = Math.cos(a); return H(-0.015 + 0.03 * q + w * Math.sin(a), 0.0 + 0.02 * q + sway * q + w * 0.4 * (c > 0 ? -0.4 * c : c), s * (0.07 + 0.2 * q)); }); }));
  }
  for (let i = 0; i < 13; i++) { const q = (i % 5) / 4, z = 0.018 * ((i * 0.618 % 1) * 2 - 1), sw = 0.02 * Math.sin(2 * TAU * t - 1), P = H(0.25 + 0.07 * q, -0.13, z); b.lock('beard', [P, [P[0] + 0.012, P[1] - 0.09, z * 1.3], [P[0] + 0.03 + sw, P[1] - 0.17 - 0.04 * (1 - Math.abs(q - 0.5) * 2), z * 0.9]], 0.016, { n: 8, tip: 0.1, root: 1 }); }
  legs(b, t, dy, LEGS);
  const wag = 0.03 * Math.sin(2 * TAU * t);
  b.tube('tail', [[0.62, 1.07 + dy, 0, 0.045, 0.045], [0.7, 1.15 + dy, wag * 0.5, 0.042, 0.05], [0.755, 1.25 + dy, wag, 0.026, 0.036], [0.78, 1.31 + dy, wag * 1.2, 0.008, 0.01]], { k: 0.04, steps: 6 });
  return b;
}

export const mats = { coat: { color: '#7d5a3b', gloss: 0.2 }, dark: { color: '#2a201b', gloss: 0.26 }, pale: { color: '#c2b299', gloss: 0.2 }, horn: { color: '#6f6250', gloss: 0.4 }, hoof: { color: '#2e2722', gloss: 0.4 }, iris: { color: '#b58a35', gloss: 0.95 }, pupil: { color: '#0b0908', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  const h = 1 + 0.1 * hair(p[0] + 0.7 * p[1], p[1] + 0.4 * p[2]);
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot((p[0] - e.at[0]) / 0.62, (p[1] - e.at[1]) / 0.3) < e.r || Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) > e.r * 0.9 ? 'pupil' : 'iris'; }
  if (name === 'horn') return ['horn', 0.9 + 0.14 * Math.sin(u * 85) - 0.25 * u];
  if (name === 'beard') return ['dark', 1.2];
  if (name.endsWith('hoof')) return ['hoof', 0.85 + 0.3 * u];
  if (name === 'muzzle') return ['dark', 1.1];
  if (name === 'nostril' || name === 'lip') return ['dark', 0.4];
  if (name === 'ear') return ['coat', up > 0.2 ? 0.7 : 0.95];
  if (/cannon|tendon|fetlock|pastern/.test(name)) return ['coat', h * 0.28];
  if (/foreleg|knee|gaskin|hock|cord/.test(name)) return ['coat', h * (1 - 0.72 * ease(clamp((0.56 - p[1]) / 0.17)))];
  if (name === 'head') return Math.abs(p[2]) > 0.035 && Math.abs(p[1] - 1.295 - 0.62 * (p[0] + 0.98)) < 0.017 ? ['pale', h] : ['coat', h * (0.95 - 0.5 * ease(clamp((-1.0 - p[0]) / 0.12)))];
  const back = ease(clamp(1 - (Math.abs(p[2]) - 0.015) / 0.035)) * clamp((p[1] - 1.05) / 0.05), low = ease(clamp((0.66 - p[1]) / 0.1)) * (/trunk/.test(name) ? 1 : 0);
  return ['coat', h * (1 - 0.68 * Math.max(back, low * 0.8, name === 'tail' ? 0.6 : 0))];
}
export const creature = { view: { from: [-4.8, 2.1, 8.6], to: [-0.12, 0.88, 0], fov: 15.5, size: 1000 }, motion: { seconds: 1.05, frames: 22 }, still: 0.36, step: 0.055, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0092 };
export { views } from './views.mjs';
