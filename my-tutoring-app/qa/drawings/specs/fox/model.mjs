/** A red fox walking to the left. Drawn at about three times life size (0.4 m at the shoulder), as legs.mjs asks. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.6, pastern: 0.045, lift: 0.85, curl: 0.85, hoof: 0.92, down: 0.6, follow: 1.8,
  fore: { blade: [-0.33, 1.04], point: [-0.5, 0.83], elbow: [-0.35, 0.67], bones: [0.37, 0.19], toe: -0.38, wide: 0.12, z: 0.075, flesh: 0.72, bone: 0.72 },
  hind: { hip: [0.46, 0.92], bones: [0.33, 0.36, 0.25], toe: 0.52, wide: 0.125, z: 0.085, flesh: 0.8, bone: 0.74 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.54, 0.9, 0, 0.14, 0.11], [-0.43, 0.9, 0, 0.22, 0.155], [-0.25, 0.905, 0, 0.245, 0.175], [0, 0.93, 0, 0.225, 0.175], [0.22, 0.955, 0, 0.205, 0.165], [0.42, 0.97, 0, 0.195, 0.155], [0.55, 0.96, 0, 0.155, 0.13], [0.62, 0.95, 0, 0.09, 0.08]]), { k: 0.05, steps: 12 });
  const H = frame([-0.76, 1.24 + dy - 0.012 * nod], -(13 + 2 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  b.tube('neck', [[-0.4, 0.98 + dy, 0, 0.2, 0.14], [-0.56, 1.07 + dy, 0, 0.17, 0.135], [-0.7, 1.17 + dy - 0.006 * nod, 0, 0.145, 0.13]], { k: 0.07, steps: 10 });
  T('head', [[-0.02, 0, 0, 0.125, 0.135], [0.07, 0.012, 0, 0.125, 0.14], [0.15, -0.01, 0, 0.095, 0.105], [0.2, -0.03, 0, 0.072, 0.075]], { steps: 7 });
  T('head', [[0.18, -0.042, 0, 0.062, 0.062], [0.28, -0.058, 0, 0.046, 0.046], [0.375, -0.07, 0, 0.034, 0.034]], { k: 0.035, steps: 7 });
  T('jaw', [[0.1, -0.095, 0, 0.05, 0.075], [0.23, -0.108, 0, 0.026, 0.04], [0.345, -0.107, 0, 0.016, 0.022]], { k: 0.018 });
  T('nose', [[0.393, -0.06, 0, 0.02, 0.023]], { k: 0.008 });
  for (const s of [1, -1]) {
    T('head', [[0.05, -0.055, s * 0.095, 0.075, 0.05]], { k: 0.05 }); // the ruff of the cheek
    T('lip', [[0.17, -0.09, s * 0.07, 0.0038, 0.012], [0.27, -0.09, s * 0.045, 0.0038, 0.012], [0.37, -0.09, s * 0.022, 0.0038, 0.012]], { k: 0.005, cut: true });
    b.eye('eye', b.outside(H(0.165, 0.014, s * 0.03), [-0.5, 0.05, s * 0.86], -0.0145), 0.0235);
    b.loft('ear', Array.from({ length: 13 }, (_, i) => { const q = i / 12, w = 0.088 * (1 - q) ** 0.7 * (0.85 + 0.6 * q * (1 - q)) + 0.003; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.42 * (c > 0 ? -0.5 * c : c); return H(-0.02 + deep * 0.68 - x * w * 0.73 + 0.01 * q, 0.07 + 0.235 * q - 0.045 * x * (1 - q), s * (0.09 + 0.03 * q + deep * 0.73 + x * w * 0.68)); }); }));
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.25, r = b.outside(H(0.31 + 0.012 * (i % 2), -0.062 - 0.008 * i, s * 0.02), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] + 0.02, r[1] + a * 0.04, r[2] + s * 0.08], [r[0] + 0.07, r[1] - 0.01 + a * 0.12, r[2] + s * 0.17]], 0.002, { n: 7, flat: 1, tip: 0.35, root: 1 }); }
  }
  legs(b, t, dy, LEGS);
  const w = (q) => 0.09 * q * Math.sin(TAU * t - 1.7 * q), v = (q) => 0.025 * q * Math.cos(2 * TAU * t - 2.4 * q);
  b.tube('tail', [[0.58, 1.02, 0, 0.065, 0.06], [0.72, 0.99, w(0.2), 0.075, 0.07], [0.92, 0.9, w(0.4), 0.115, 0.108], [1.14, 0.79, w(0.62), 0.135, 0.125], [1.35, 0.72, w(0.82), 0.115, 0.108], [1.5, 0.71, w(0.95), 0.065, 0.06], [1.58, 0.72, w(1), 0.02, 0.02]].map((p, i) => [p[0], p[1] + dy + v(i / 6), ...p.slice(2)]), { k: 0.05, steps: 10 });
  return b;
}

export const mats = { coat: { color: '#96502d', gloss: 0.2 }, white: { color: '#c9bfb0', gloss: 0.18 }, black: { color: '#241d1b', gloss: 0.3 }, nose: { color: '#141112', gloss: 0.7 }, eye: { color: '#1a0d06', gloss: 0.95 }, whisker: { color: '#3a322e', gloss: 0.2 } };
export function paint(name, u, up, side, p) {
  const h = 1 + 0.085 * hair(p[0] + 0.4 * p[1], p[1] + 0.3 * p[2]), fray = 0.012 * Math.sin(p[1] * 90 + p[0] * 40) + 0.01 * Math.sin(p[2] * 130 + p[0] * 60);
  if (name === 'eye' || name === 'nose' || name === 'whisker') return name;
  if (name === 'lip') return ['black', 0.7];
  if (name === 'jaw' || (name === 'head' && p[0] < -1.09 && up < 0.2)) return ['white', h];
  if (name === 'ear') return up > 0.3 && u > 0.06 && u < 0.88 ? ['white', 0.75] : u > 0.35 ? ['black', 1.2] : ['coat', 0.9];
  if (name === 'tail') { const k = 1 + 0.13 * hair(u * 1.1, side * 0.22 + up * 0.1); return u > 0.73 + fray * 2 ? ['white', k] : ['coat', k * (0.96 - 0.22 * ease(clamp((u - 0.4) / 0.4)))]; }
  if (name === 'head' && Math.abs(p[2]) > 0.02 && p[1] + 0.35 * (p[0] + 0.9) < 1.155 + fray * 0.6) return ['white', h];
  if (/neck|trunk/.test(name) && p[0] < -0.4 && p[1] - 0.55 * (p[0] + 0.56) < 0.93 + fray * 0.6 && Math.abs(p[2]) < 0.11 + fray * 0.5) return ['white', h];
  if (/paw|claw|cannon|tendon|fetlock|pastern/.test(name) || (/foreleg|knee|gaskin|hock|cord/.test(name) && p[1] < 0.44 + fray * 0.4)) return ['black', 1.1 * (1 + 0.1 * hair(p[1], p[0] + p[2]))];
  return ['coat', h * (1 + 0.25 * ease(clamp((0.82 - p[1]) / 0.12)) - 0.15 * ease(clamp((p[1] - 1.05) / 0.08)))];
}
export const creature = { view: { from: [-5.0, 1.9, 8.2], to: [0.28, 0.72, 0], fov: 16.5, size: 1000 }, motion: { seconds: 0.95, frames: 20 }, still: 0.36, step: 0.055, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0092 };
export { views } from './views.mjs';
