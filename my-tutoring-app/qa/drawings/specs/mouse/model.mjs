/** A grey house mouse walking to the left. Drawn at about fifteen times life size, as legs.mjs asks. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.3, pastern: 0.035, lift: 0.5, curl: 0.7, hoof: 0.72, down: 0.58, follow: 1.4,
  fore: { blade: [-0.4, 0.6], point: [-0.56, 0.41], elbow: [-0.4, 0.28], bones: [0.14, 0.1], toe: -0.48, wide: 0.16, z: 0.13, flesh: 0.72, bone: 0.56 },
  hind: { hip: [0.34, 0.44], bones: [0.21, 0.2, 0.13], toe: 0.28, wide: 0.24, z: 0.2, flesh: 0.86, bone: 0.58 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), Y = (l) => l.map(p => [p[0], p[1] + dy - 0.07, ...p.slice(2)]), sniff = 0.006 * Math.sin(3 * TAU * t);
  b.tube('trunk', Y([[-0.62, 0.56, 0, 0.17, 0.16], [-0.48, 0.57, 0, 0.225, 0.205], [-0.26, 0.6, 0, 0.285, 0.25], [0, 0.63, 0, 0.335, 0.3], [0.26, 0.6, 0, 0.34, 0.31], [0.46, 0.52, 0, 0.275, 0.26], [0.6, 0.44, 0, 0.18, 0.18], [0.68, 0.38, 0, 0.08, 0.08]]), { k: 0.05, steps: 12 });
  const H = frame([-0.68, 0.58 + dy * 0.4], -14), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  T('head', [[-0.06, 0, 0, 0.175, 0.165], [0.08, 0.01, 0, 0.172, 0.165], [0.2, -0.02, 0, 0.132, 0.122], [0.3, -0.055, 0, 0.083, 0.076], [0.38, -0.075 + sniff, 0, 0.05, 0.047]], { k: 0.06, steps: 8 });
  T('jaw', [[0.18, -0.12, 0, 0.05, 0.06], [0.32, -0.125, 0, 0.024, 0.032]], { k: 0.025 });
  T('nose', [[0.425, -0.066 + sniff, 0, 0.022, 0.026]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('head', [[0.335, -0.088, s * 0.03, 0.038, 0.034]], { k: 0.03 });
    b.eye('eye', b.outside(H(0.205, 0.045, s * 0.03), [-0.35, 0.2, s * 0.91], -0.014), 0.039);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.172 * Math.sin(Math.PI * (0.2 + 0.795 * q)) ** 0.62 + 0.002; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.3 * (c > 0 ? -0.6 * c : c); return H(0.015 + deep * 0.6 - x * w * 0.8 - 0.05 * q, 0.095 + 0.31 * q, s * (0.115 + 0.1 * q + deep * 0.8 + x * w * 0.6)); }); }));
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2, tw = 0.03 * Math.sin(3 * TAU * t), r = b.outside(H(0.325 + 0.014 * (i % 3), -0.066 - 0.007 * (i - 3), s * 0.03), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] - 0.01, r[1] + 0.015 + a * 0.08, r[2] + s * 0.13], [r[0] + 0.06 + tw, r[1] - 0.01 + a * 0.24, r[2] + s * 0.29]], 0.0026, { n: 8, flat: 1, tip: 0.3, root: 1 }); }
  }
  legs(b, t, dy, LEGS);
  const w = (q) => 0.1 * q * Math.sin(TAU * t - 3 * q);
  b.tube('tail', [[0.62, 0.32 + dy, 0, 0.05, 0.05], [0.76, 0.22, w(0.12), 0.034, 0.034], [0.95, 0.13, w(0.3), 0.028, 0.028], [1.18, 0.1, w(0.5), 0.023, 0.023], [1.4, 0.15, w(0.7), 0.019, 0.019], [1.56, 0.28, w(0.87), 0.014, 0.014], [1.62, 0.44, w(1), 0.007, 0.007]], { k: 0.035, steps: 12 });
  return b;
}

export const mats = { coat: { color: '#6a6560', gloss: 0.22 }, pale: { color: '#a39d96', gloss: 0.2 }, skin: { color: '#b08a80', gloss: 0.32 }, eye: { color: '#0a0707', gloss: 0.96 }, whisker: { color: '#d8d0c4', gloss: 0.2 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'whisker') return name;
  if (name === 'nose' || /paw/.test(name)) return 'skin';
  if (/claw/.test(name)) return ['pale', 1.1];
  if (name === 'ear') return ['skin', up > 0.2 ? 0.72 : 0.95];
  if (name === 'tail') return u < 0.04 ? 'coat' : ['skin', 0.86 + 0.09 * Math.sin(u * 330)]; // rings of scales
  const h = 1 + 0.055 * hair(p[0] * 1.5 + 0.3 * p[1], p[1] * 1.5 + 0.8 * p[2]), low = ease(clamp((0.45 - p[1]) / 0.16));
  if (name === 'jaw') return ['pale', h];
  return ['coat', h * (1 + 0.7 * low * (/trunk/.test(name) ? 1 : 0.4) - 0.2 * ease(clamp((p[1] - 0.72) / 0.15)))];
}
export const creature = { view: { from: [-4.8, 1.9, 7.6], to: [0.32, 0.47, 0], fov: 16.5, size: 1000 }, motion: { seconds: 0.45, frames: 16 }, still: 0.36, step: 0.05, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0095 };
export { views } from './views.mjs';
