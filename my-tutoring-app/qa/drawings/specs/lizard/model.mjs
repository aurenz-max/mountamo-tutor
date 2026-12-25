/** A green lizard on the ground, facing left. One unit is about 12 cm. */
import { Body, frame } from '../../kit/flesh.mjs';
import { inFrame, moved } from '../../kit/critters.mjs';
import { TAU } from '../../kit/legs.mjs';

/** It runs on the spot. Its body bends from side to side, and the legs across from each other go together. */
export function build(t = 0) {
  const S = Math.sin(TAU * t), wave = (x) => 0.05 * (x < 0 ? 0.6 : 0.6 + x) * (Math.sin(3.2 * x - TAU * t) - Math.sin(3.2 * x)), move = ([x, y, z]) => [x, y, z + wave(x)];
  const body = new Body(), b = moved(body, move);
  b.tube('body', [[-0.5, 0.26, 0.02, 0.085, 0.09], [-0.34, 0.25, 0.02, 0.115, 0.13], [-0.1, 0.23, 0, 0.13, 0.155], [0.14, 0.22, -0.03, 0.12, 0.14], [0.32, 0.2, -0.04, 0.09, 0.095], [0.55, 0.15, 0.0, 0.066, 0.068], [0.8, 0.1, 0.1, 0.05, 0.05], [1.05, 0.07, 0.24, 0.037, 0.037], [1.3, 0.055, 0.28, 0.026, 0.026], [1.5, 0.05, 0.18, 0.014, 0.014], [1.6, 0.05, 0.06, 0.006, 0.006]], { k: 0.04, steps: 12 });
  const H = frame([-0.62, 0.34, 0.03], 8), T = inFrame(b, H, 0.03);
  b.tube('body', [[-0.46, 0.27, 0.02, 0.09, 0.09], [-0.58, 0.325, 0.03, 0.09, 0.095]], { k: 0.06 });
  T('head', [[-0.02, 0, 0, 0.1, 0.108], [0.08, 0.005, 0, 0.1, 0.108], [0.18, -0.015, 0, 0.074, 0.082], [0.27, -0.03, 0, 0.044, 0.05]], { steps: 7 });
  for (const s of [1, -1]) {
    T('mouth', [[0.04, -0.045, s * 0.098, 0.004, 0.016], [0.16, -0.045, s * 0.08, 0.004, 0.016], [0.305, -0.04, s * 0.012, 0.004, 0.016]], { k: 0.005, cut: true });
    T('mouth', [[0.285, -0.005, s * 0.024, 0.006, 0.006]], { k: 0.004, cut: true });
    T('head', [[0.1, 0.065, s * 0.06, 0.036, 0.034]], { k: 0.03 });
    b.eye('eye', b.outside(H(0.105, 0.045, s * 0.06), [-0.35, 0.3, s * 0.88], -0.012), 0.032);
    for (const [hx, ex, fx, z] of [[-0.36, -0.28, -0.52, 0.36], [0.24, 0.12, 0.3, 0.36]]) {
      const ahead = hx < 0 ? 1 : -1, reach = ahead * 0.07 * (1 - s * Math.cos(TAU * t)), up = 0.07 * Math.max(0, -s * ahead * S), knee = [ex + reach, 0.24 + up * 0.5, s * 0.29], foot = [fx + reach, 0.04 + up, s * z];
      b.tube('leg', [[hx, 0.2, s * 0.09, 0.07, 0.065], [...knee, 0.046, 0.046]], { k: 0.03 }); b.tube('leg', [[...knee, 0.044, 0.044], [foot[0] + 0.01, 0.07 + up, foot[2], 0.032, 0.032]], { k: 0.015 });
      for (let i = 0; i < 5; i++) { const a = rad0(180 + s * (i - 1.6) * 26); b.tube('leg', [[foot[0], 0.045 + up, foot[2], 0.024, 0.024], [foot[0] + 0.07 * Math.cos(a), 0.035 + up, foot[2] - 0.07 * Math.sin(a), 0.014, 0.014], [foot[0] + 0.14 * Math.cos(a), 0.018 + up, foot[2] - 0.14 * Math.sin(a), 0.01, 0.01]], { k: 0.01 }); }
    }
  }
  return body;
}
const rad0 = (d) => (d * Math.PI) / 180;
export const mats = { skin: { color: '#4b9a2c', gloss: 0.35 }, pale: { color: '#b7c66a', gloss: 0.3 }, dark: { color: '#23401a', gloss: 0.4 }, eye: { color: '#100c06', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'mouth') return ['dark', 0.8];
  const s = 1 + 0.14 * Math.sin(p[0] * 95 + p[2] * 30) * Math.sin(p[1] * 95 + p[2] * 95);
  if (name === 'body' && u < 0.97 && up > 0.45) return ['pale', s];
  if (name === 'body' && Math.sin(p[0] * 26) > 0.35 && up < 0.05) return ['dark', 1.35 * s];
  if (name === 'head' && p[1] < 0.3) return ['pale', s];
  return ['skin', s];
}
export const creature = { view: { from: [-4.4, 3.8, 6.6], to: [0.36, 0.14, 0], fov: 15.5, size: 1000 }, motion: { seconds: 0.8, frames: 20 }, still: 0, step: 0.05, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.0088 };
