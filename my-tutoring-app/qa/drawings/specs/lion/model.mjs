/** A male lion walking to the left. About life size, 1.2 m at the shoulder. `bigCat` builds the body for other big cats too. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.72, pastern: 0.05, lift: 0.9, curl: 0.85, hoof: 1.4, down: 0.63, follow: 1.7,
  fore: { blade: [-0.44, 1.12], point: [-0.62, 0.86], elbow: [-0.45, 0.68], bones: [0.37, 0.2], toe: -0.49, wide: 0.165, z: 0.11, flesh: 1.0, bone: 1.15 },
  hind: { hip: [0.56, 0.95], bones: [0.34, 0.36, 0.22], toe: 0.6, wide: 0.16, z: 0.115, flesh: 1.02, bone: 1.05 },
};
/** The body, legs, head and tail of a big cat, with its head carried at `poll`. */
export function bigCat(b, t, { poll = [-1.0, 1.2], tuft = true } = {}) {
  const dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), roll = 0.014 * Math.sin(TAU * t), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.dy = dy;
  b.tube('trunk', Y([[-0.66, 0.9, 0, 0.17, 0.14], [-0.52, 0.91, 0, 0.26, 0.2], [-0.28, 0.915, 0, 0.275, 0.225], [0.02, 0.92, 0, 0.255, 0.225], [0.3, 0.95, 0, 0.235, 0.205], [0.54, 0.98, 0, 0.225, 0.19], [0.7, 0.97, 0, 0.165, 0.14], [0.77, 0.96, 0, 0.09, 0.09]]), { k: 0.06, steps: 12 });
  const nod = Math.cos(2 * TAU * (t - 0.1)), o = [poll[0], poll[1] + dy - 0.012 * nod], H = frame(o, -(9 + nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  b.tube('neck', [[-0.5, 1.0 + dy, 0, 0.23, 0.17], [-0.74, 1.09 + dy, 0, 0.2, 0.16], [poll[0] + 0.05, o[1] - 0.02, 0, 0.165, 0.15]], { k: 0.08, steps: 10 });
  T('head', [[-0.03, -0.005, 0, 0.155, 0.15], [0.07, 0.01, 0, 0.15, 0.165], [0.17, -0.002, 0, 0.118, 0.13]], { steps: 7 });
  T('head', [[0.19, -0.02, 0, 0.09, 0.082], [0.3, -0.04, 0, 0.07, 0.06], [0.355, -0.045, 0, 0.056, 0.052]], { k: 0.05 }); // a long straight nose
  T('chin', [[0.19, -0.14, 0, 0.058, 0.07], [0.32, -0.15, 0, 0.042, 0.046]], { k: 0.035 });
  T('nose', [[0.385, -0.03, 0, 0.026, 0.044], [0.403, -0.045, 0, 0.019, 0.026]], { k: 0.008 });
  for (const s of [1, -1]) {
    T('pad', [[0.26, -0.092, s * 0.05, 0.06, 0.056], [0.345, -0.09, s * 0.037, 0.05, 0.046]], { k: 0.02 });
    T('head', [[0.07, -0.07, s * 0.1, 0.1, 0.07]], { k: 0.06 }); // cheek
    T('head', [[0.16, 0.06, s * 0.065, 0.03, 0.035]], { k: 0.04 }); // brow
    T('lip', [[0.2, -0.14, s * 0.093, 0.005, 0.016], [0.29, -0.137, s * 0.074, 0.005, 0.016], [0.392, -0.118, s * 0.02, 0.005, 0.014]], { k: 0.006, cut: true });
    b.eye('eye', b.outside(H(0.205, 0.028, s * 0.055), [-0.66, 0.05, s * 0.75], -0.016), 0.027);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.082 * Math.sqrt(1 - clamp((q - 0.3) / 0.71) ** 2) + 0.002; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.4 * c : c); return H(0.0 + deep * 0.7 - x * w * 0.7, 0.1 + 0.13 * q, s * (0.105 + 0.045 * q + deep * 0.68 + x * w * 0.68)); }); }));
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2, r = b.outside(H(0.3 + 0.014 * (i % 2), -0.085 - 0.012 * (i - 2), s * 0.06), [-0.1, 0, s], -0.003); b.lock('whisker', [r, [r[0] - 0.03, r[1] + 0.01 + a * 0.05, r[2] + s * 0.1], [r[0] + 0.03, r[1] - 0.02 + a * 0.16, r[2] + s * 0.21]], 0.0026, { n: 8, flat: 1, tip: 0.35, root: 1 }); }
  }
  legs(b, t, (x) => dy + (x < 0 ? roll : -roll), LEGS);
  const w = (q) => 0.1 * q * Math.sin(TAU * t - 2.2 * q);
  b.tube('tail', Y([[0.74, 1.04, 0, 0.055, 0.052], [0.9, 0.98, w(0.15), 0.04, 0.038], [1.02, 0.8, w(0.35), 0.032, 0.031], [1.09, 0.58, w(0.6), 0.029, 0.029], [1.18, 0.4, w(0.8), 0.027, 0.027], [1.32, 0.34, w(1), 0.022, 0.022]]), { k: 0.05, steps: 8 });
  if (tuft) b.tube('tuft', Y([[1.3, 0.345, w(1), 0.03, 0.03], [1.38, 0.35, w(1.1), 0.05, 0.045], [1.46, 0.38, w(1.2), 0.012, 0.012]]), { k: 0.015 });
  return { H, T, dy };
}
/** A gold eye with a round pupil that looks ahead. */
export function catEye(p, body, look = [-0.76, 0.02, 0.65]) {
  const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)), d = [0, 1, 2].map(i => (p[i] - e.at[i]) / e.r), k = d[0] * look[0] + d[1] * look[1] + d[2] * look[2] * Math.sign(e.at[2]);
  return k > 0.9 ? 'dark' : k > 0.52 ? 'iris' : ['dark', 0.8];
}

export function build(t = 0) {
  const b = new Body(), { H, dy } = bigCat(b, t), lag = 0.012 * Math.cos(2 * TAU * (t - 0.3)), P = (l) => l.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]);
  // The mane: a thick ruff round the face, down the throat and over the shoulders.
  b.tube('mane', P([[-0.0, 0.14, 0, 0.09, 0.1], [-0.12, 0.13, 0, 0.13, 0.15], [-0.32, 0.06, 0, 0.17, 0.19]]), { k: 0.09, steps: 8 });
  b.tube('mane', [[-0.98, 1.05 + dy, 0, 0.2, 0.2], [-0.84, 1.0 + dy, lag, 0.29, 0.245], [-0.66, 0.97 + dy, lag, 0.3, 0.255], [-0.48, 1.0 + dy, 0, 0.2, 0.2]], { k: 0.08, steps: 8 });
  b.tube('mane', [[-0.98, 0.98 + dy, 0, 0.12, 0.1], [-0.86, 0.8 + dy, lag * 1.5, 0.13, 0.12], [-0.74, 0.68 + dy, lag * 2, 0.07, 0.07]], { k: 0.09, steps: 6 });
  for (const s of [1, -1]) b.tube('mane', P([[-0.02, 0.1, s * 0.13, 0.07, 0.06], [-0.045, -0.04, s * 0.19, 0.12, 0.075], [-0.0, -0.18, s * 0.13, 0.1, 0.075]]), { k: 0.06, steps: 8 });
  // Thick soft clumps of it, combed back and down from the face, melt into one another.
  const o = [-1.0, 1.13 + dy], clumps = [];
  for (const s of [1, -1]) for (const [n, from, len, r, a0, a1] of [[10, 0.3, 0.2, 0.052, 2.05, 4.5], [9, 0.2, 0.21, 0.05, 1.7, 4.5], [8, 0.1, 0.2, 0.045, 1.6, 4.7]]) for (let i = 0; i < n; i++) {
    const h = Math.sin(i * 12.99 + n * 78.2) * 43758.5, wild = h - Math.floor(h) - 0.5, a = a0 + ((i + 0.3 * wild) / (n - 1)) * (a1 - a0), L = len * (1 + 0.5 * wild) * (a > 4.1 ? 0.7 : 1);
    clumps.push([0, 0.35, 0.7, 1].map((q) => { const d = from + L * q; return [...b.outside([o[0] - d * Math.cos(a) * 0.95 + lag * q, o[1] + d * Math.sin(a) - 0.1 * q * q, s * 0.22], [0, 0, s], -0.012 + 0.012 * q), r * [0.6, 1, 0.75, 0.16][Math.round(q * 3)], r * [0.6, 0.85, 0.6, 0.16][Math.round(q * 3)]]; }));
  }
  for (const c of clumps) if (c.every((p) => Math.abs(p[2]) < 0.34)) b.tube('clump', c, { k: 0.028, steps: 5 });
  return b;
}

export const mats = { coat: { color: '#9a7546', gloss: 0.22 }, mane: { color: '#54331c', gloss: 0.12 }, pale: { color: '#b89c74', gloss: 0.2 }, pink: { color: '#7b554a', gloss: 0.45 }, dark: { color: '#15100d', gloss: 0.9 }, iris: { color: '#a9782a', gloss: 0.95 }, whisker: { color: '#e4e0d8', gloss: 0.2 }, claw: { color: '#3a2c22', gloss: 0.4 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return catEye(p, body);
  if (name === 'whisker' || name === 'claw') return name;
  if (name.endsWith('claw')) return 'claw';
  if (name === 'nose') return 'pink';
  if (name === 'lip') return ['dark', 0.8];
  const y = p[1] - body.dy, h = 1 + 0.06 * hair(p[0] + 0.4 * y, y + 0.5 * p[2]);
  if (name === 'chin' || name === 'pad') return ['pale', h];
  if (name === 'tuft') return ['mane', 0.7];
  if (name === 'ear') return up > 0.35 && u < 0.88 ? ['coat', 0.5] : ['coat', 1];
  if (name === 'mane' || name === 'clump') { // gold near the face, dark brown behind and below
    const r = Math.hypot(y - 1.14, p[0] + 1.04), v = (p[0] * 0.86 + y * 0.5) * 75 + 2.5 * Math.sin(y * 13 + p[2] * 9) + p[2] * 14, w = name === 'clump' ? side * 5 + up * 5 + u : v * 0.5;
    const strand = 0.2 * Math.sin(w * 2) + 0.16 * Math.sin(w * 4.3 + 1) + 0.12 * Math.sin(w * 8.1 + 3 * Math.sin(u * 7));
    return ['mane', (1 + strand) * (name === 'clump' ? 0.75 + 0.35 * u : 0.75) * (1.7 - 1.05 * ease(clamp((r - 0.14) / 0.32)))];
  }
  return ['coat', h * (1 + (/trunk/.test(name) ? 0.22 * ease(clamp((0.8 - y) / 0.12)) : 0) + 0.12 * ease(clamp((0.35 - y) / 0.2)))];
}
export const creature = { view: { from: [-5.6, 2.0, 7.6], to: [0.08, 0.76, 0], fov: 18, size: 1000 }, motion: { seconds: 1.25, frames: 22 }, still: 0.36, step: 0.05, fill: 0.22, build, mats, paint, base: 'coat', cell: 0.0098 };
export { views } from './views.mjs';
