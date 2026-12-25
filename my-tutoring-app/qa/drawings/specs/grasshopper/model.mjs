/** A grasshopper on the ground, facing left. One unit is about 3 cm. */
import { Body, along } from '../../kit/flesh.mjs';
import { about, moved } from '../../kit/critters.mjs';
import { TAU } from '../../kit/legs.mjs';

/** It chirps: the big back legs rub on the wings, and then it feels about with its antennae. */
export function build(t = 0) {
  const rub = t < 0.6 ? 8 * Math.sin((TAU / 2) * 5 * t) ** 2 : 0, feel = Math.sin(TAU * t), move = (p, name) => {
    if (name === 'thigh' || name === 'spur' || (name === 'limb' && p[0] > 0.5)) return about(p, [0.04, 0.4], rub);
    return name === 'limb' && p[1] > 0.55 && p[0] < -0.6 ? about(p, [-0.66, 0.59], 9 * feel * (p[2] > 0 ? 1 : -1)) : p;
  };
  const body = new Body(), b = moved(body, move);
  b.tube('belly', [[-0.16, 0.42, 0, 0.12, 0.115], [0.1, 0.41, 0, 0.115, 0.11], [0.4, 0.38, 0, 0.095, 0.09], [0.7, 0.35, 0, 0.066, 0.062], [0.92, 0.35, 0, 0.026, 0.026]], { k: 0.02, steps: 12 });
  b.tube('chest', [[-0.46, 0.47, 0, 0.125, 0.115], [-0.3, 0.49, 0, 0.15, 0.13], [-0.12, 0.49, 0, 0.135, 0.12]], { k: 0.02, steps: 8 });
  b.tube('head', [[-0.52, 0.52, 0, 0.115, 0.105], [-0.6, 0.47, 0, 0.115, 0.1], [-0.64, 0.36, 0, 0.075, 0.075]], { k: 0.015, steps: 8 });
  for (const s of [1, -1]) {
    b.tube('eyeball', [[-0.6, 0.545, s * 0.075, 0.05, 0.036]], { k: 0.004 });
    b.tube('limb', [[-0.66, 0.59, s * 0.035, 0.013, 0.013], [-0.86, 0.86, s * 0.1, 0.01, 0.01], [-1.02, 0.96, s * 0.2, 0.008, 0.008]], { k: 0.005, steps: 9 });
    b.tube('limb', [[-0.67, 0.32, s * 0.03, 0.013, 0.013], [-0.71, 0.26, s * 0.04, 0.011, 0.011]], { k: 0.006 });
    // Folded wings lie along the back.
    b.loft('wing', Array.from({ length: 20 }, (_, i) => { const q = i / 19, h = 0.1 * Math.sin(Math.PI * (0.12 + 0.86 * q)) ** 0.7 + 0.004; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU; return [-0.22 + 1.32 * q, 0.5 - 0.06 * q + h * Math.cos(a), s * (0.075 - 0.025 * q + 0.014 * Math.sin(a) + 0.03 * Math.max(0, -Math.cos(a)))]; }); }));
    for (const [hx, kx, fx, z] of [[-0.4, -0.5, -0.7, 0.3], [-0.2, -0.1, -0.22, 0.34]]) { b.tube('limb', [[hx, 0.38, s * 0.09, 0.034, 0.034], [kx, 0.4, s * 0.24, 0.022, 0.022]], { k: 0.01 }); b.tube('limb', [[kx, 0.4, s * 0.24, 0.02, 0.02], [fx, 0.03, s * z, 0.014, 0.014], [fx - 0.09, 0.016, s * (z + 0.01), 0.013, 0.013]], { k: 0.008 }); }
    // The jumping leg: a thick thigh up to a high knee, then a long thin shin.
    b.tube('thigh', [[0.04, 0.4, s * 0.13, 0.06, 0.045], [0.24, 0.6, s * 0.18, 0.088, 0.05], [0.46, 0.84, s * 0.2, 0.05, 0.036], [0.58, 0.96, s * 0.2, 0.034, 0.03]], { k: 0.012, steps: 9 });
    b.tube('limb', [[0.58, 0.96, s * 0.2, 0.03, 0.028], [0.66, 0.6, s * 0.22, 0.02, 0.02], [0.78, 0.06, s * 0.25, 0.017, 0.017]], { k: 0.008, steps: 7 }); b.tube('limb', [[0.78, 0.05, s * 0.25, 0.018, 0.018], [0.64, 0.018, s * 0.26, 0.015, 0.015]], { k: 0.008 });
    for (let i = 0; i < 7; i++) { const q = 0.2 + i * 0.11, x = 0.6 + 0.17 * q, y = 0.92 - 0.84 * q; b.lock('spur', [[x + 0.015, y, s * 0.225], [x + 0.045, y - 0.01, s * 0.23], [x + 0.065, y - 0.035, s * 0.235]], 0.008, { n: 5, flat: 1, root: 1 }); }
  }
  return body;
}
export const mats = { green: { color: '#5a9e24', gloss: 0.4 }, pale: { color: '#a8bf4c', gloss: 0.35 }, dark: { color: '#4a3a1c', gloss: 0.4 }, eye: { color: '#5a2a12', gloss: 0.9 } };
export function paint(name, u, up, side, p) {
  if (name === 'eyeball') return 'eye';
  if (name === 'spur') return 'dark';
  if (name === 'belly') return ['pale', Math.sin(p[0] * 48) > 0.75 ? 0.65 : 1];
  if (name === 'wing') return ['green', 0.8 + 0.12 * Math.sin(p[0] * 40 + p[1] * 90)];
  if (name === 'thigh') return ['green', Math.abs(Math.sin(u * 34 + up)) > 0.85 ? 0.7 : 1.15];
  if (name === 'limb') return ['green', 1.2];
  return ['green', name === 'chest' && Math.abs(up) > 0.8 ? 0.75 : 1.05];
}
export const creature = { view: { from: [-4.2, 2.2, 7.0], to: [0.03, 0.46, 0], fov: 14.5, size: 1000 }, motion: { seconds: 1.8, frames: 30 }, still: 0, step: 0.05, fill: 0.28, build, mats, paint, base: 'green', cell: 0.0076 };
