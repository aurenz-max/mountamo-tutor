/** A brown rat walking to the left, low and quick. Drawn at about seven times life size, as legs.mjs asks. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.36, pastern: 0.035, lift: 0.5, curl: 0.7, hoof: 0.72, down: 0.58, follow: 1.4,
  fore: { blade: [-0.4, 0.6], point: [-0.56, 0.41], elbow: [-0.42, 0.28], bones: [0.14, 0.1], toe: -0.48, wide: 0.16, z: 0.13, flesh: 0.72, bone: 0.56 },
  hind: { hip: [0.42, 0.44], bones: [0.21, 0.2, 0.13], toe: 0.36, wide: 0.24, z: 0.2, flesh: 0.86, bone: 0.58 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), Y = (l) => l.map(p => [p[0], p[1] + dy - 0.07, ...p.slice(2)]), sniff = 0.006 * Math.sin(3 * TAU * t);
  b.tube('trunk', Y([[-0.72, 0.53, 0, 0.16, 0.14], [-0.56, 0.54, 0, 0.22, 0.19], [-0.3, 0.57, 0, 0.275, 0.24], [0, 0.61, 0, 0.325, 0.29], [0.3, 0.6, 0, 0.345, 0.315], [0.55, 0.53, 0, 0.29, 0.27], [0.72, 0.44, 0, 0.19, 0.18], [0.82, 0.38, 0, 0.09, 0.09]]), { k: 0.05, steps: 12 });
  const H = frame([-0.76, 0.51 + dy * 0.4], -9), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  T('head', [[-0.06, 0, 0, 0.165, 0.15], [0.08, 0.005, 0, 0.158, 0.145], [0.2, -0.02, 0, 0.125, 0.11], [0.32, -0.055, 0, 0.083, 0.074], [0.43, -0.075 + sniff, 0, 0.052, 0.048]], { k: 0.06, steps: 8 });
  T('jaw', [[0.2, -0.12, 0, 0.05, 0.06], [0.36, -0.125, 0, 0.024, 0.032]], { k: 0.025 });
  T('nose', [[0.475, -0.066 + sniff, 0, 0.022, 0.026]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('head', [[0.38, -0.088, s * 0.03, 0.038, 0.034]], { k: 0.03 });
    b.eye('eye', b.outside(H(0.235, 0.035, s * 0.03), [-0.35, 0.2, s * 0.91], -0.012), 0.031);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.105 * Math.sin(Math.PI * (0.2 + 0.795 * q)) ** 0.62 + 0.002; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.3 * (c > 0 ? -0.6 * c : c); return H(0.015 + deep * 0.6 - x * w * 0.8 - 0.05 * q, 0.105 + 0.19 * q, s * (0.105 + 0.075 * q + deep * 0.8 + x * w * 0.6)); }); }));
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.2, tw = 0.03 * Math.sin(3 * TAU * t), r = b.outside(H(0.37 + 0.014 * (i % 3), -0.066 - 0.007 * (i - 3), s * 0.03), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] - 0.01, r[1] + 0.015 + a * 0.08, r[2] + s * 0.13], [r[0] + 0.06 + tw, r[1] - 0.01 + a * 0.24, r[2] + s * 0.29]], 0.0026, { n: 8, flat: 1, tip: 0.3, root: 1 }); }
  }
  legs(b, t, dy, LEGS);
  const w = (q) => 0.1 * q * Math.sin(TAU * t - 3 * q);
  b.tube('tail', [[0.76, 0.32 + dy, 0, 0.066, 0.066], [0.92, 0.22, w(0.12), 0.05, 0.05], [1.12, 0.12, w(0.3), 0.042, 0.042], [1.36, 0.08, w(0.5), 0.034, 0.034], [1.6, 0.1, w(0.7), 0.027, 0.027], [1.8, 0.18, w(0.87), 0.019, 0.019], [1.94, 0.3, w(1), 0.009, 0.009]], { k: 0.035, steps: 12 });
  return b;
}

export const mats = { coat: { color: '#6b5440', gloss: 0.22 }, pale: { color: '#9c8b78', gloss: 0.2 }, skin: { color: '#a47c70', gloss: 0.32 }, eye: { color: '#0a0707', gloss: 0.96 }, whisker: { color: '#d8d0c4', gloss: 0.2 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'whisker') return name;
  if (name === 'nose' || /paw/.test(name)) return 'skin';
  if (/claw/.test(name)) return ['pale', 1.1];
  if (name === 'ear') return ['skin', up > 0.2 ? 0.72 : 0.95];
  if (name === 'tail') return u < 0.04 ? 'coat' : ['skin', 0.86 + 0.09 * Math.sin(u * 330)]; // rings of scales
  const h = 1 + 0.055 * hair(p[0] * 1.5 + 0.3 * p[1], p[1] * 1.5 + 0.8 * p[2]), low = ease(clamp((0.42 - p[1]) / 0.14));
  if (name === 'jaw') return ['pale', h];
  return ['coat', h * (1 + 0.7 * low * (/trunk/.test(name) ? 1 : 0.4) - 0.2 * ease(clamp((p[1] - 0.72) / 0.15)))];
}
export const creature = { view: { from: [-4.8, 1.9, 7.6], to: [0.42, 0.42, 0], fov: 18, size: 1000 }, motion: { seconds: 0.6, frames: 18 }, still: 0.36, step: 0.05, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0095 };
export { views } from './views.mjs';
