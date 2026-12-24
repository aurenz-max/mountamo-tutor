/** A grey wolf walking to the left. Drawn at about one and a half times life size (0.8 m at the shoulder), as legs.mjs asks. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, mix, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.6, pastern: 0.045, lift: 0.85, curl: 0.85, hoof: 1.15, down: 0.6, follow: 1.8,
  fore: { blade: [-0.33, 1.04], point: [-0.5, 0.83], elbow: [-0.35, 0.67], bones: [0.37, 0.19], toe: -0.38, wide: 0.12, z: 0.075, flesh: 0.86, bone: 0.86 },
  hind: { hip: [0.46, 0.92], bones: [0.33, 0.36, 0.25], toe: 0.52, wide: 0.125, z: 0.085, flesh: 0.9, bone: 0.86 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.56, 0.9, 0, 0.17, 0.12], [-0.44, 0.905, 0, 0.27, 0.175], [-0.25, 0.915, 0, 0.29, 0.2], [0, 0.93, 0, 0.225, 0.175], [0.22, 0.955, 0, 0.205, 0.165], [0.42, 0.97, 0, 0.195, 0.155], [0.55, 0.96, 0, 0.155, 0.13], [0.62, 0.95, 0, 0.09, 0.08]]), { k: 0.05, steps: 12 });
  const H = frame([-0.8, 1.22 + dy - 0.012 * nod], -(13 + 2 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  b.tube('neck', [[-0.38, 1.0 + dy, 0, 0.26, 0.175], [-0.56, 1.08 + dy, 0, 0.225, 0.175], [-0.7, 1.16 + dy - 0.006 * nod, 0, 0.18, 0.16]], { k: 0.07, steps: 10 });
  T('head', [[-0.02, 0, 0, 0.125, 0.135], [0.07, 0.012, 0, 0.125, 0.14], [0.15, -0.01, 0, 0.095, 0.105], [0.2, -0.03, 0, 0.072, 0.075]], { steps: 7 });
  T('head', [[0.18, -0.045, 0, 0.074, 0.074], [0.3, -0.058, 0, 0.061, 0.06], [0.42, -0.068, 0, 0.05, 0.049]], { k: 0.035, steps: 7 });
  T('jaw', [[0.1, -0.095, 0, 0.05, 0.075], [0.24, -0.122, 0, 0.034, 0.052], [0.385, -0.12, 0, 0.022, 0.034]], { k: 0.018 });
  T('nose', [[0.45, -0.045, 0, 0.028, 0.033]], { k: 0.008 });
  for (const s of [1, -1]) {
    T('head', [[0.05, -0.055, s * 0.095, 0.075, 0.05]], { k: 0.05 }); // the ruff of the cheek
    T('lip', [[0.17, -0.1, s * 0.08, 0.0038, 0.012], [0.29, -0.1, s * 0.058, 0.0038, 0.012], [0.43, -0.095, s * 0.03, 0.0038, 0.012]], { k: 0.005, cut: true });
    b.eye('eye', b.outside(H(0.165, 0.014, s * 0.03), [-0.5, 0.05, s * 0.86], -0.0145), 0.0235);
    b.loft('ear', Array.from({ length: 13 }, (_, i) => { const q = i / 12, w = 0.074 * (1 - q) ** 0.7 * (0.85 + 0.6 * q * (1 - q)) + 0.003; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.42 * (c > 0 ? -0.5 * c : c); return H(-0.02 + deep * 0.68 - x * w * 0.73 + 0.01 * q, 0.085 + 0.165 * q - 0.045 * x * (1 - q), s * (0.09 + 0.03 * q + deep * 0.73 + x * w * 0.68)); }); }));
  }
  legs(b, t, dy, LEGS);
  const w = (q) => 0.09 * q * Math.sin(TAU * t - 1.7 * q), v = (q) => 0.025 * q * Math.cos(2 * TAU * t - 2.4 * q);
  b.tube('tail', [[0.58, 1.03, 0, 0.065, 0.06], [0.7, 0.97, w(0.2), 0.075, 0.07], [0.82, 0.83, w(0.4), 0.1, 0.095], [0.9, 0.66, w(0.62), 0.11, 0.1], [0.96, 0.5, w(0.82), 0.09, 0.085], [1.01, 0.38, w(0.95), 0.05, 0.048], [1.03, 0.32, w(1), 0.015, 0.015]].map((p, i) => [p[0], p[1] + dy + v(i / 6), ...p.slice(2)]), { k: 0.05, steps: 10 });
  return b;
}

export const mats = { coat: { color: '#7d7870', gloss: 0.18 }, nose: { color: '#141112', gloss: 0.7 }, dark: { color: '#231f1e', gloss: 0.3 }, iris: { color: '#b98a2c', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'nose') return name;
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)), d = Math.hypot(p[0] - e.at[0] + e.r * 0.25, p[1] - e.at[1]) / e.r; return d < 0.42 ? 'nose' : d < 0.82 ? 'iris' : 'nose'; }
  if (name === 'lip') return ['dark', 0.7];
  if (name.endsWith('claw')) return ['dark', 1];
  const [x, y] = p, h = 1 + 0.12 * hair((x + 0.45 * y) * 0.85, (y + 0.3 * p[2]) * 0.85), fray = 0.02 * Math.sin(x * 60 + 4 * Math.sin(y * 30)) + 0.015 * Math.sin(x * 23);
  if (name === 'jaw') return ['coat', 1.6 * h];
  if (name === 'ear') return up > 0.3 && u > 0.06 && u < 0.88 ? ['coat', 1.25] : ['coat', u > 0.6 ? 0.55 : 0.85];
  if (name === 'tail') return ['coat', h * (u > 0.85 ? 0.45 : 0.8 + 0.35 * clamp(-side * 0.5 + 0.3))];
  const back = ease(clamp((y + fray - 1.0 - 0.05 * Math.sin(x * 5)) / 0.12)), coat = 1 - 0.62 * back + 0.6 * ease(clamp((0.8 + fray - y) / 0.1)); // a dark saddle, a pale belly
  if (name === 'head') { const e = Math.min(...body.eyes.map((q) => Math.hypot(x - q.at[0], y - q.at[1]))), low = ease(clamp((1.2 - y + 0.38 * (-x - 0.95)) / 0.06)); return ['coat', h * mix(0.82 + 0.7 * low - 0.3 * ease(clamp((0.05 - e) / 0.025)), coat, ease(clamp((x + fray - body.eyes[0].at[0] - 0.03) / 0.15)))]; } // pale cheeks and muzzle
  if (/trunk|neck/.test(name)) return ['coat', h * coat];
  return ['coat', h * (1 + 0.5 * ease(clamp((0.62 - y) / 0.25)))];
}
export const creature = { view: { from: [-5.0, 1.9, 8.2], to: [-0.02, 0.74, 0], fov: 14.6, size: 1000 }, motion: { seconds: 0.95, frames: 20 }, still: 0.36, step: 0.055, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0092 };
export { views } from './views.mjs';
