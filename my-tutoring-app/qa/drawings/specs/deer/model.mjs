/** A stag walking to the left. Drawn at about life size. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, legs } from '../../kit/legs.mjs';
import { inFrame, eyes } from '../../kit/critters.mjs';

const LEGS = {
  stride: 0.62, pastern: 0.08, lift: 0.8, curl: 0.9, cloven: true, hoof: 0.72, down: 0.62,
  fore: { blade: [-0.34, 1.16], point: [-0.52, 0.95], elbow: [-0.37, 0.77], bones: [0.38, 0.28], toe: -0.42, wide: 0.125, z: 0.09, flesh: 0.74, bone: 0.68 },
  hind: { hip: [0.44, 1.06], bones: [0.33, 0.37, 0.33], toe: 0.5, wide: 0.13, z: 0.1, flesh: 0.78, bone: 0.68 },
};
export function build(t = 0) {
  const b = new Body(), dy = 0.012 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.56, 0.99, 0, 0.11, 0.09], [-0.46, 0.98, 0, 0.21, 0.145], [-0.26, 0.98, 0, 0.245, 0.175], [0, 1.0, 0, 0.225, 0.18], [0.24, 1.04, 0, 0.205, 0.17], [0.45, 1.06, 0, 0.2, 0.16], [0.6, 1.05, 0, 0.12, 0.1]]), { k: 0.05, steps: 12 });
  b.tube('neck', [[-0.42, 1.06 + dy, 0, 0.2, 0.12], [-0.57, 1.24 + dy, 0, 0.145, 0.095], [-0.68, 1.43 + dy, 0, 0.11, 0.08], [-0.74, 1.58 + dy - 0.01 * nod, 0, 0.088, 0.072]], { k: 0.07, steps: 10 });
  const H = frame([-0.76, 1.65 + dy - 0.012 * nod], -(20 + 2 * nod)), T = inFrame(b, H, 0.03);
  T('head', [[-0.03, 0, 0, 0.082, 0.078], [0.07, 0, 0, 0.088, 0.08], [0.17, -0.022, 0, 0.06, 0.054], [0.27, -0.036, 0, 0.046, 0.042], [0.33, -0.04, 0, 0.036, 0.036]], { steps: 7 });
  T('jaw', [[0.06, -0.07, 0, 0.045, 0.055], [0.27, -0.072, 0, 0.022, 0.03]], { k: 0.03 });
  T('nose', [[0.352, -0.026, 0, 0.022, 0.029]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('mouth', [[0.2, -0.066, s * 0.044, 0.004, 0.012], [0.34, -0.06, s * 0.016, 0.004, 0.014]], { k: 0.005, cut: true });
    b.loft('ear', Array.from({ length: 13 }, (_, i) => { const q = i / 12, w = 0.055 * Math.sin(Math.PI * (0.16 + 0.83 * q)) ** 0.8 + 0.002; return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, x = w * Math.sin(a), c = Math.cos(a), d = w * 0.35 * (c > 0 ? -0.35 * c : c); return H(-0.05 - 0.05 * q + d, 0.045 + 0.1 * q + x * 0.8, s * (0.06 + 0.17 * q) - s * x * 0.3); }); }));
    // An antler: one long beam that sweeps back and up, with tines that point forward.
    const A = (f, u, z) => H(f, u, s * z), beam = [[-0.01, 0.07, 0.045], [-0.09, 0.18, 0.1], [-0.17, 0.33, 0.2], [-0.13, 0.5, 0.27], [-0.01, 0.65, 0.27], [0.06, 0.74, 0.22]], tine = (a, m, c, r = 0.017) => b.tube('antler', [[...A(...a), r, r], [...A(...m), r * 0.8, r * 0.8], [...A(...c), 0.004, 0.004]], { k: 0.012, steps: 6 });
    b.tube('antler', beam.map((p, i) => [...A(...p), 0.026 - 0.004 * i, 0.026 - 0.004 * i]), { k: 0.015, steps: 9 });
    tine([-0.05, 0.12, 0.07], [0.05, 0.16, 0.09], [0.13, 0.27, 0.09]); tine([-0.16, 0.3, 0.18], [-0.04, 0.33, 0.21], [0.05, 0.45, 0.2]); tine([-0.12, 0.52, 0.27], [0.02, 0.52, 0.3], [0.12, 0.61, 0.3]); tine([-0.12, 0.5, 0.27], [-0.17, 0.62, 0.3], [-0.17, 0.76, 0.3]);
  }
  eyes(b, H, [0.1, 0.01, 0.045], 0.025);
  legs(b, t, dy, LEGS);
  b.tube('tail', Y([[0.62, 1.12, 0, 0.045, 0.05], [0.7, 1.06, 0, 0.045, 0.05], [0.73, 0.96, 0, 0.02, 0.025]]), { k: 0.03 });
  return b;
}
export const mats = { coat: { color: '#8a5228', gloss: 0.16 }, white: { color: '#d3c5ac', gloss: 0.12 }, antler: { color: '#c2a77c', gloss: 0.3 }, dark: { color: '#231a17', gloss: 0.5 }, eye: { color: '#110b08', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'antler') return name;
  if (name === 'nose' || name.endsWith('hoof')) return 'dark';
  if (name === 'mouth') return ['dark', 0.8];
  if (name === 'jaw') return ['white', 0.95];
  const h = 1 + 0.07 * hair((p[0] + 0.5 * p[1]) * 0.8, (p[1] - 0.3 * p[0]) * 0.8);
  if (name === 'tail') return ['white', 1];
  if (name === 'ear') return up > 0.2 && u < 0.85 ? ['white', 0.8] : ['coat', 0.9];
  if (/trunk/.test(name) && (p[1] < 0.8 || p[0] > 0.6)) return ['white', h];
  if (name === 'neck' && p[0] < -0.6 && p[1] < 1.42 - (p[0] + 0.6) * 1.2 - 0.12 && p[1] > 1.3) return ['white', 0.9 * h];
  return ['coat', h * (1 - 0.35 * clamp((0.55 - p[1]) / 0.4))];
}
export const creature = { view: { from: [-4.8, 2.3, 9.2], to: [-0.1, 1.2, 0], fov: 17.6, size: 1000 }, motion: { seconds: 1.4, frames: 22 }, still: 0.36, step: 0.05, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0098 };
