/** A long-necked plant eater walking to the left. One unit is about 5 m. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, legs } from '../../kit/legs.mjs';
import { inFrame, eyes } from '../../kit/critters.mjs';

const LEGS = {
  stride: 0.42, pastern: 0.05, lift: 0.7, curl: 0.5, hoof: 1.7, down: 0.68, follow: 1,
  fore: { blade: [-0.4, 0.98], point: [-0.5, 0.78], elbow: [-0.42, 0.6], bones: [0.3, 0.2], toe: -0.42, wide: 0.2, z: 0.17, flesh: 1.1, bone: 1.9 },
  hind: { hip: [0.42, 0.86], bones: [0.3, 0.3, 0.18], toe: 0.44, wide: 0.2, z: 0.18, flesh: 1.05, bone: 1.8 },
};
export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.58, 0.95, 0, 0.17, 0.14], [-0.42, 0.88, 0, 0.29, 0.24], [-0.12, 0.84, 0, 0.35, 0.32], [0.2, 0.84, 0, 0.33, 0.3], [0.45, 0.85, 0, 0.25, 0.22], [0.72, 0.8, 0.02, 0.155, 0.13], [1.0, 0.66, 0.06, 0.095, 0.085], [1.32, 0.5, 0.12, 0.055, 0.05], [1.62, 0.44, 0.16, 0.03, 0.028], [1.86, 0.5, 0.16, 0.01, 0.01]]), { k: 0.08, steps: 12 });
  b.tube('neck', Y([[-0.46, 0.98, 0, 0.22, 0.16], [-0.64, 1.18, 0, 0.155, 0.12], [-0.78, 1.46, 0, 0.115, 0.095], [-0.87, 1.78, 0, 0.095, 0.08], [-0.95, 2.06, 0, 0.085, 0.074], [-1.02, 2.2, 0, 0.08, 0.075]]), { k: 0.1, steps: 12 });
  const H = frame([-1.05, 2.25 + dy], -12), T = inFrame(b, H, 0.04);
  T('head', [[-0.04, 0, 0, 0.095, 0.092], [0.06, 0.01, 0, 0.1, 0.095], [0.16, -0.02, 0, 0.074, 0.075], [0.25, -0.032, 0, 0.06, 0.066], [0.29, -0.034, 0, 0.044, 0.054]], { steps: 7 });
  T('head', [[0.05, -0.075, 0, 0.045, 0.065], [0.24, -0.078, 0, 0.026, 0.048]], { k: 0.02 });
  for (const s of [1, -1]) { T('mouth', [[0.1, -0.058, s * 0.076, 0.0045, 0.014], [0.21, -0.062, s * 0.066, 0.0045, 0.014], [0.325, -0.05, s * 0.02, 0.0045, 0.014]], { k: 0.005, cut: true }); T('mouth', [[0.285, 0.004, s * 0.028, 0.008, 0.008]], { k: 0.005, cut: true }); T('head', [[0.07, 0.07, s * 0.055, 0.025, 0.022]], { k: 0.03 }); }
  eyes(b, H, [0.095, 0.03, 0.05], 0.026);
  legs(b, t, dy, LEGS);
  return b;
}
export const mats = { skin: { color: '#4f8a4a', gloss: 0.28 }, pale: { color: '#a9bd7c', gloss: 0.24 }, claw: { color: '#d3c8a4', gloss: 0.4 }, dark: { color: '#1c2a1a', gloss: 0.4 }, eye: { color: '#0e0b08', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'mouth') return ['dark', 0.9];
  if (name.endsWith('hoof')) return u < 0.4 ? ['claw', 1] : ['skin', 0.85];
  const x = p[0], y = p[1], scale = 1 + 0.08 * Math.sin(x * 60 + 1.3 * Math.sin(y * 30)) * Math.sin(y * 60 + p[2] * 40);
  if (name === 'trunk') { const mid = x < 0.45 ? 0.85 : 0.85 - 0.4 * (x - 0.45); if (y < mid - 0.16 && x < 1.1) return ['pale', scale]; }
  if (name === 'neck' && x < -0.5 && up < -0.45) return ['pale', scale];
  const spot = Math.sin(x * 17 + 1.5 * Math.sin(y * 9)) * Math.sin(y * 19 + 1.2 * Math.sin(x * 11));
  return ['skin', scale * (spot > 0.45 && !/foreleg|gaskin|cannon|pastern/.test(name) ? 0.68 : 1)];
}
export const creature = { view: { from: [-5.6, 2.4, 9.6], to: [0.25, 1.14, 0], fov: 20.5, size: 1000 }, motion: { seconds: 2.4, frames: 22 }, still: 0.36, step: 0.055, fill: 0.22, build, mats, paint, base: 'skin', cell: 0.0115 };
