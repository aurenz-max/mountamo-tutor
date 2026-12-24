/** A pink farm pig (Large White) walking to the left. Drawn at twice life size, as legs.mjs asks. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, legs } from '../../kit/legs.mjs';

const LEGS = {
  stride: 0.46, pastern: 0.07, lift: 0.6, curl: 0.8, cloven: true, hoof: 0.8, down: 0.62,
  fore: { blade: [-0.48, 0.86], point: [-0.64, 0.64], elbow: [-0.5, 0.46], bones: [0.21, 0.16], toe: -0.54, wide: 0.2, z: 0.15, flesh: 1.05, bone: 0.92 },
  hind: { hip: [0.6, 0.72], bones: [0.21, 0.23, 0.19], toe: 0.66, wide: 0.19, z: 0.16, flesh: 1.0, bone: 0.92 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.74, 0.7, 0, 0.22, 0.18], [-0.58, 0.7, 0, 0.32, 0.26], [-0.3, 0.7, 0, 0.36, 0.305], [0.05, 0.695, 0, 0.37, 0.325], [0.4, 0.715, 0, 0.36, 0.315], [0.68, 0.735, 0, 0.31, 0.275], [0.86, 0.74, 0, 0.21, 0.19], [0.94, 0.74, 0, 0.11, 0.1]]), { k: 0.05, steps: 12 });
  const o = [-0.9, 0.86 + dy - 0.022 * nod], H = frame(o, -(27 + 3 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.04, ...q });
  b.tube('trunk', [[-0.66, 0.72 + dy, 0, 0.3, 0.235], [-0.86, 0.75 + dy - 0.01 * nod, 0, 0.23, 0.185]], { k: 0.08, steps: 1 });
  T('head', [[-0.04, -0.05, 0, 0.17, 0.155], [0.08, -0.06, 0, 0.158, 0.138], [0.19, -0.085, 0, 0.118, 0.1], [0.26, -0.093, 0, 0.092, 0.081], [0.325, -0.094, 0, 0.076, 0.072]], { steps: 7 });
  T('head', [[0.1, -0.175, 0, 0.055, 0.08], [0.24, -0.165, 0, 0.032, 0.05], [0.33, -0.16, 0, 0.022, 0.036]], { k: 0.03 }); // lower jaw
  // The snout is a flat disc of gristle.
  const disc = (f, k) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * TAU; return H(f + 0.012 * Math.sin(a), -0.092 + 0.079 * k * Math.sin(a), 0.076 * k * Math.cos(a)); });
  b.loft('snout', [disc(0.35, 0.9), disc(0.39, 0.98), disc(0.41, 1), disc(0.4155, 0.95), disc(0.417, 0.5)], { cap: true });
  for (const s of [1, -1]) {
    b.loft('hole', [0.3, 1].map((k, i) => Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TAU; return H(0.4185 + 0.001 * i, -0.09 + 0.024 * k * Math.sin(a), s * 0.03 + 0.0135 * k * Math.cos(a)); })).reverse(), { cap: true });
    T('head', [[0.06, -0.12, s * 0.09, 0.1, 0.055]], { k: 0.06 }); // cheek
    T('lid', [[0.105, 0.018, s * 0.124, 0.011, 0.012], [0.135, 0.028, s * 0.123, 0.011, 0.013], [0.165, 0.01, s * 0.115, 0.009, 0.01]], { k: 0.015 });
    b.eye('eye', H(0.136, 0.0, s * 0.122), 0.021);
    const flap = 0.02 * Math.sin(2 * TAU * t + s);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { // a broad leaf that stands up and leans forward
      const q = i / 11, w = 0.088 * Math.sin(Math.PI * (0.2 + 0.79 * q)) ** 0.8 + 0.003;
      return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, across = w * Math.sin(a), c = Math.cos(a), deep = w * 0.3 * (c > 0 ? -0.35 * c : c) + 0.25 * across * across / w; return H(-0.045 + 0.02 * q + 0.1 * q * q + across * 0.72 - deep * 0.3, 0.075 + 0.2 * q - 0.03 * q * q + flap * q + across * 0.15, s * (0.095 + 0.06 * q - across * 0.5 + deep * 0.8)); });
    }));
  }
  T('mouth', [[0.2, -0.148, 0.09, 0.005, 0.03], [0.34, -0.142, 0.06, 0.005, 0.03]], { k: 0.008, cut: true });
  legs(b, t, dy, LEGS);
  // A curled tail.
  b.tube('tail', Array.from({ length: 22 }, (_, i) => { const q = i / 21, a = q * TAU * 1.35 - 0.6, r = 0.052 * (1 - 0.25 * q) * clamp(q * 4); return [0.955 + 0.075 * q + r * Math.cos(a) * 0.7, 0.9 + dy + r * Math.sin(a) + 0.01 * Math.sin(2 * TAU * t - q * 3), r * Math.cos(a) * 0.9 + 0.02 * q, 0.019 * (1 - 0.55 * q), 0.019 * (1 - 0.55 * q)]; }), { k: 0.008, steps: 3 });
  return b;
}

export const mats = { skin: { color: '#c08474', gloss: 0.3 }, rosy: { color: '#bb7568', gloss: 0.38 }, hoof: { color: '#54433a', gloss: 0.4 }, eye: { color: '#0d0a0a', gloss: 0.94 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'hole') return ['rosy', 0.12];
  if (name === 'snout') return 'rosy';
  if (name.endsWith('hoof')) return ['hoof', 0.8 + 0.3 * u];
  if (name === 'mouth') return ['skin', 0.45];
  if (name === 'ear') return ['skin', 0.95 - 0.12 * u];
  return ['skin', 1 - 0.3 * clamp(1 - p[1] / 0.3)];
}
export const creature = { view: { from: [-4.6, 1.9, 8.2], to: [-0.1, 0.55, 0], fov: 16.5, size: 1000 }, motion: { seconds: 0.95, frames: 22 }, still: 0.36, step: 0.036, fill: 0.2, build, mats, paint, base: 'skin', cell: 0.0095 };
export { views } from './views.mjs';
