/** A dromedary walking to the left. Drawn at about two thirds life size. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';
import { inFrame, ear, eyes } from '../../kit/critters.mjs';

const LEGS = {
  stride: 0.72, pastern: 0.07, lift: 0.8, curl: 0.8, cloven: true, hoof: 1.05, down: 0.62,
  fore: { blade: [-0.4, 1.3], point: [-0.56, 1.08], elbow: [-0.42, 0.9], bones: [0.46, 0.33], toe: -0.46, wide: 0.15, z: 0.12, flesh: 0.86, bone: 0.95 },
  hind: { hip: [0.5, 1.2], bones: [0.38, 0.42, 0.36], toe: 0.5, wide: 0.15, z: 0.13, flesh: 0.78, bone: 0.95 },
};
export function build(t = 0) {
  const b = new Body(), dy = 0.014 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.66, 1.15, 0, 0.14, 0.11], [-0.54, 1.14, 0, 0.27, 0.17], [-0.3, 1.13, 0, 0.32, 0.22], [0, 1.17, 0, 0.32, 0.25], [0.3, 1.24, 0, 0.27, 0.23], [0.55, 1.25, 0, 0.21, 0.18], [0.7, 1.22, 0, 0.12, 0.11]]), { k: 0.05, steps: 12 });
  b.tube('hump', Y([[-0.36, 1.4, 0, 0.12, 0.1], [-0.1, 1.56, 0, 0.21, 0.14], [0.04, 1.68, 0, 0.19, 0.1], [0.2, 1.52, 0, 0.17, 0.13], [0.42, 1.4, 0, 0.11, 0.1]]), { k: 0.13 });
  // The neck drops from the chest and then rises.
  b.tube('neck', [[-0.5, 1.16 + dy, 0, 0.23, 0.13], [-0.74, 1.05 + dy, 0, 0.155, 0.1], [-0.98, 1.1 + dy, 0, 0.12, 0.085], [-1.13, 1.32 + dy, 0, 0.1, 0.075], [-1.17, 1.58 + dy, 0, 0.09, 0.07], [-1.18, 1.76 + dy - 0.01 * nod, 0, 0.09, 0.075]], { k: 0.09, steps: 10 });
  const H = frame([-1.2, 1.83 + dy - 0.015 * nod], -(12 + 2 * nod)), T = inFrame(b, H, 0.03);
  T('head', [[-0.04, 0, 0, 0.09, 0.085], [0.07, 0.005, 0, 0.098, 0.09], [0.19, -0.02, 0, 0.074, 0.066], [0.3, -0.04, 0, 0.064, 0.058], [0.37, -0.048, 0, 0.056, 0.055]], { steps: 7 });
  T('head', [[0.36, -0.085, 0, 0.04, 0.046], [0.22, -0.1, 0, 0.034, 0.045], [0.06, -0.08, 0, 0.05, 0.06]], { k: 0.025 });
  for (const s of [1, -1]) {
    T('mouth', [[0.22, -0.084, s * 0.062, 0.0045, 0.014], [0.32, -0.078, s * 0.055, 0.0045, 0.016], [0.415, -0.07, s * 0.02, 0.0045, 0.016]], { k: 0.006, cut: true });
    T('mouth', [[0.385, -0.012, s * 0.03, 0.009, 0.012]], { k: 0.006, cut: true });
    T('lid', [[0.085, 0.045, s * 0.08, 0.016, 0.014], [0.13, 0.04, s * 0.073, 0.014, 0.012]], { k: 0.02 });
    ear(b, H, s, { f: -0.05, u: 0.06, z: 0.065, tall: 0.09, wide: 0.034, lean: 0.04, out: 0.03, point: 1 });
  }
  eyes(b, H, [0.115, 0.012, 0.05], 0.026);
  legs(b, t, dy, LEGS);
  b.tube('tail', Y([[0.72, 1.24, 0, 0.035, 0.035], [0.82, 1.05, 0, 0.024, 0.024], [0.83, 0.82, 0, 0.018, 0.018]]), { k: 0.03, steps: 8 });
  for (let i = 0; i < 12; i++) b.lock('tuft', [[0.83, 0.84 + dy, (i - 6) * 0.003], [0.84 + 0.02 * Math.sin(i), 0.74 + dy, (i - 6) * 0.007], [0.83, 0.64 + dy + 0.02 * Math.cos(i * 2), (i - 6) * 0.005]], 0.014, { n: 7 });
  return b;
}
export const mats = { coat: { color: '#b98a50', gloss: 0.14 }, dark: { color: '#5b3b20', gloss: 0.3 }, eye: { color: '#120b08', gloss: 0.95 }, hoof: { color: '#7a5c3a', gloss: 0.3 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'mouth') return ['dark', 0.6];
  if (name === 'tuft') return 'dark';
  if (name.endsWith('hoof')) return 'hoof';
  const h = 1 + 0.08 * hair((p[0] + 0.5 * p[1]) * 0.8, (p[1] - 0.3 * p[0]) * 0.8);
  return ['coat', h * (name === 'hump' ? 1 - 0.28 * ease(clamp((p[1] - 1.55) / 0.25)) : 1) * (/trunk/.test(name) ? 1 + 0.2 * clamp((1.0 - p[1]) / 0.15) : 1)];
}
export const creature = { view: { from: [-5, 2.4, 9.6], to: [-0.17, 1.0, 0], fov: 17.5, size: 1000 }, motion: { seconds: 1.7, frames: 22 }, still: 0.36, step: 0.05, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0105 };
