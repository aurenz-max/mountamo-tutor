/** A yellow Labrador at a trot, going left. Drawn at about twice life size (0.57 m at the withers), as legs.mjs asks. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.56, pastern: 0.05, lift: 1.25, curl: 0.8, hoof: 1.12, down: 0.44, follow: 1.7, order: { LH: 0, RF: 0.02, RH: 0.5, LF: 0.52 }, // the feet land in diagonal pairs
  fore: { blade: [-0.32, 1.1], point: [-0.53, 0.86], elbow: [-0.36, 0.68], bones: [0.36, 0.2], toe: -0.36, wide: 0.15, z: 0.105, flesh: 0.8, bone: 0.82 },
  hind: { hip: [0.46, 0.94], bones: [0.33, 0.35, 0.24], toe: 0.54, wide: 0.135, z: 0.11, flesh: 0.84, bone: 0.84 },
};

export function build(t = 0) {
  const b = new Body(), dy = -0.024 * Math.cos(2 * TAU * (t - 0.22)), nod = Math.cos(2 * TAU * (t - 0.3)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.56, 0.9, 0, 0.15, 0.11], [-0.46, 0.91, 0, 0.245, 0.17], [-0.28, 0.915, 0, 0.29, 0.2], [-0.05, 0.94, 0, 0.27, 0.205], [0.2, 0.975, 0, 0.225, 0.18], [0.42, 0.99, 0, 0.205, 0.165], [0.56, 0.98, 0, 0.17, 0.14], [0.63, 0.98, 0, 0.1, 0.09]]), { k: 0.05, steps: 12 });
  const o = [-0.76, 1.42 + dy - 0.012 * nod], H = frame(o, -(14 + 2 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  b.tube('neck', [[-0.38, 1.02 + dy, 0, 0.23, 0.15], [-0.54, 1.15 + dy, 0, 0.18, 0.125], [-0.67, 1.29 + dy - 0.006 * nod, 0, 0.145, 0.115], [-0.75, 1.39 + dy - 0.01 * nod, 0, 0.125, 0.11]], { k: 0.07, steps: 10 });
  T('head', [[0.0, 0.0, 0, 0.112, 0.112], [0.08, 0.018, 0, 0.122, 0.122], [0.16, 0.012, 0, 0.104, 0.11], [0.195, -0.005, 0, 0.082, 0.09]], { steps: 7 });
  T('head', [[0.17, -0.06, 0, 0.082, 0.086], [0.27, -0.068, 0, 0.076, 0.078], [0.36, -0.068, 0, 0.071, 0.073], [0.41, -0.07, 0, 0.06, 0.063]], { k: 0.022, steps: 7 }); // the muzzle, set below the brow
  T('head', [[0.1, -0.115, 0, 0.065, 0.082], [0.25, -0.142, 0, 0.038, 0.058], [0.375, -0.142, 0, 0.026, 0.04]], { k: 0.02 });
  T('nose', [[0.425, -0.024, 0, 0.026, 0.036], [0.452, -0.034, 0, 0.024, 0.031]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('nostril', [[0.465, -0.032, s * 0.022, 0.008, 0.009]], { k: 0.004, cut: true });
    T('head', [[0.13, 0.062, s * 0.06, 0.03, 0.03]], { k: 0.035 }); // brow
    T('head', [[0.08, -0.05, s * 0.07, 0.07, 0.045]], { k: 0.05 }); // cheek
    T('lip', [[0.17, -0.112, s * 0.094, 0.0045, 0.014], [0.26, -0.118, s * 0.079, 0.0045, 0.016], [0.36, -0.114, s * 0.066, 0.0045, 0.016], [0.425, -0.106, s * 0.034, 0.0045, 0.016]], { k: 0.006, cut: true });
    const E = b.outside(H(0.176, 0.022, s * 0.04), [-0.35, 0, s * 0.937], -0.013);
    b.eye('eye', E, 0.0225);
    T('lid', [[0.147, 0.03, s * 0.092, 0.009, 0.01], [0.172, 0.046, s * 0.09, 0.009, 0.012], [0.198, 0.034, s * 0.08, 0.008, 0.01]], { k: 0.014 });
    const swing = 0.05 * Math.cos(2 * TAU * (t - 0.42)); // ears lag behind the bounce
    b.loft('ear', Array.from({ length: 13 }, (_, i) => {
      const q = i / 12, w = 0.083 * Math.sin(Math.PI * (0.2 + 0.77 * q)) ** 0.7 + 0.004;
      return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, across = w * Math.sin(a), c = Math.cos(a); return H(-0.015 + 0.055 * q + across, 0.075 - 0.235 * q + across * 0.3 * (1 - q) - 0.02 * (1 - q) * (across / w) ** 2, s * (0.075 + 0.075 * ease(clamp(q * 2.6)) + (0.012 + swing * 0.6) * q + c * 0.012 - 0.5 * across * across / w * (1 - q))); });
    }));
  }
  legs(b, t, dy, LEGS);
  const wag = Math.sin(TAU * t), sway = (q) => 0.13 * q * q * Math.sin(TAU * t - 1.6 * q);
  b.tube('tail', [[0.58, 1.07, 0, 0.055, 0.052], [0.7, 1.1, sway(0.25), 0.05, 0.046], [0.86, 1.14, sway(0.55), 0.042, 0.036], [1.02, 1.22 + 0.01 * wag, sway(0.8), 0.03, 0.026], [1.14, 1.31 + 0.02 * wag, sway(1), 0.012, 0.011]].map(p => [p[0], p[1] + dy, ...p.slice(2)]), { k: 0.05, steps: 8 });
  return b;
}

export const mats = { coat: { color: '#ad8a5c', gloss: 0.3 }, pale: { color: '#c2a578', gloss: 0.26 }, ear: { color: '#936b3f', gloss: 0.3 }, dark: { color: '#1d1716', gloss: 0.6 }, claw: { color: '#3a2c22', gloss: 0.4 }, eye: { color: '#1c0e07', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'nose') return 'dark';
  if (name === 'nostril') return ['dark', 0.3];
  if (name === 'lip') return ['dark', 0.8];
  if (name === 'lid') return ['coat', 0.75];
  if (name.endsWith('claw')) return 'claw';
  if (name === 'ear') return ['ear', 1.05 - 0.15 * u];
  if (name === 'tail') return up < -0.2 ? 'pale' : 'coat';
  const hair = 1 + 0.045 * Math.sin(p[0] * 70 + 9 * p[1] + 5 * Math.sin(p[1] * 23)) * Math.sin(p[1] * 38 + p[0] * 21); // the coat lies in soft waves
  return ['coat', hair * (1 + 0.14 * clamp((0.8 - p[1]) / 0.12) * (/trunk/.test(name) ? 1 : 0))];
}
export const creature = { view: { from: [-4.8, 2.0, 8.4], to: [0.05, 0.75, 0], fov: 15.5, size: 1000 }, motion: { seconds: 0.72, frames: 20 }, still: 0.3, step: 0.04, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0095 };
export { views } from './views.mjs';
