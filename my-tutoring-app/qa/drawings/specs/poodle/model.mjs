/** A poodle standing, facing left, in a show trim. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, legs } from '../../kit/legs.mjs';
import { inFrame, eyes, pom, moved } from '../../kit/critters.mjs';

const LEGS = {
  paw: true, stride: 0.2, pastern: 0.05, lift: 0.4, curl: 0.5, hoof: 0.95, down: 0.62, follow: 1,
  fore: { blade: [-0.32, 1.1], point: [-0.5, 0.88], elbow: [-0.38, 0.7], bones: [0.38, 0.22], toe: -0.42, wide: 0.13, z: 0.1, flesh: 0.62, bone: 0.62 },
  hind: { hip: [0.36, 0.96], bones: [0.33, 0.35, 0.24], toe: 0.44, wide: 0.12, z: 0.1, flesh: 0.68, bone: 0.62 },
};
/** It trots on the spot with small steps. */
export function build(t = 0) {
  const dy = 0.014 * (Math.cos(2 * TAU * (t + 0.1)) - Math.cos(0.2 * TAU)), body = new Body(), b = moved(body, ([x, y, z]) => [x, y + dy, z]);
  b.tube('skin', [[-0.5, 0.98, 0, 0.14, 0.11], [-0.3, 0.96, 0, 0.215, 0.165], [-0.05, 0.97, 0, 0.19, 0.155], [0.2, 1.0, 0, 0.165, 0.14], [0.42, 1.0, 0, 0.15, 0.13], [0.5, 1.0, 0, 0.09, 0.09]], { k: 0.05, steps: 12 });
  b.tube('skin', [[-0.42, 1.08, 0, 0.15, 0.12], [-0.55, 1.28, 0, 0.11, 0.095], [-0.62, 1.46, 0, 0.095, 0.085]], { k: 0.06, steps: 8 });
  const H = frame([-0.65, 1.55], -8), T = inFrame(b, H, 0.03);
  T('skin', [[-0.03, 0, 0, 0.105, 0.1], [0.06, 0, 0, 0.105, 0.095], [0.15, -0.02, 0, 0.072, 0.066], [0.27, -0.035, 0, 0.052, 0.048], [0.38, -0.04, 0, 0.042, 0.04]], { steps: 7 });
  T('nose', [[0.415, -0.018, 0, 0.026, 0.03]], { k: 0.01 });
  for (const s of [1, -1]) T('mouth', [[0.2, -0.066, s * 0.05, 0.004, 0.012], [0.3, -0.068, s * 0.04, 0.004, 0.013], [0.4, -0.06, s * 0.014, 0.004, 0.013]], { k: 0.005, cut: true });
  eyes(b, H, [0.135, 0.02, 0.045], 0.023);
  legs(body, 0.3 + t, dy, LEGS);
  // The curls: a big ruff over chest and shoulders, a topknot, ears, bracelets and a tail ball.
  pom(b, 'wool', [-0.38, 1.1, 0], 0.32, 34); pom(b, 'wool', [-0.44, 0.9, 0], 0.24, 22);
  pom(b, 'wool', [-0.62, 1.73, 0], 0.175, 20); for (const s of [1, -1]) { pom(b, 'wool', [-0.58, 1.5, s * 0.155], 0.105, 12); pom(b, 'wool', [-0.57, 1.36, s * 0.17], 0.1, 12); pom(b, 'wool', [0.42, 1.06, s * 0.1], 0.13, 14); }
  const at0 = (n) => body.tubes.filter(q => q.name === n).flatMap(q => q.pts);
  for (const n of ['LF', 'RF', 'LH', 'RH']) { const c = at0(`${n} cannon`), p = c[Math.floor(c.length / 2)]; pom(body, 'wool', [p[0], p[1] + 0.01, p[2]], 0.125, 14); }
  b.tube('skin', [[0.48, 1.08, 0, 0.035, 0.035], [0.55, 1.22, 0, 0.026, 0.026], [0.59, 1.36, 0, 0.022, 0.022]], { k: 0.03 }); pom(b, 'wool', [0.6, 1.45, 0], 0.125, 14);
  return body;
}
export const mats = { wool: { color: '#d8d3ca', gloss: 0.08 }, skin: { color: '#c9b7ac', gloss: 0.2 }, dark: { color: '#1d1716', gloss: 0.6 }, eye: { color: '#1c0e07', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'nose' || name.endsWith('claw')) return 'dark';
  if (name === 'mouth') return ['dark', 0.8];
  if (name === 'wool') return ['wool', 1 + 0.07 * Math.sin(p[0] * 60 + 3 * Math.sin(p[1] * 40)) * Math.sin(p[1] * 60 + p[2] * 50)];
  return 'skin';
}
export const creature = { view: { from: [-4.8, 2.2, 8.4], to: [-0.02, 0.95, 0], fov: 15.5, size: 1000 }, motion: { seconds: 0.9, frames: 20 }, still: 0, step: 0.05, fill: 0.22, build, mats, paint, base: 'wool', cell: 0.0095 };
