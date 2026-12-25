/** A crocodile on the ground, its mouth a little open, facing left. One unit is about a metre. */
import { Body, along } from '../../kit/flesh.mjs';
import { about, moved } from '../../kit/critters.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';

/** Its top jaw comes down, not quite shut, and opens again. The tail swings from side to side. */
export function build(t = 0) {
  const shut = 0.62 * Math.sin((TAU / 2) * t) ** 2, sway = (x) => 0.24 * clamp((x - 0.5) / 1.8) ** 1.5 * (Math.sin(TAU * t - 1.2 * x) + Math.sin(1.2 * x));
  const top = (p) => about(p, [-1, 0.36], 9 * shut * clamp((-p[0] - 0.95) / 0.25));
  const move = (p, name) => (p[0] > 0.5 ? [p[0], p[1], p[2] + sway(p[0])] : name === 'jaw' || p[1] < 0.318 || p[0] > -0.95 ? p : top(p));
  const body = new Body(), b = moved(body, move);
  b.tube('body', [[-0.95, 0.36, 0, 0.15, 0.2], [-0.65, 0.35, 0, 0.2, 0.27], [-0.2, 0.33, 0, 0.24, 0.36], [0.25, 0.32, 0, 0.23, 0.33], [0.62, 0.29, 0, 0.17, 0.22], [1.0, 0.22, 0.03, 0.13, 0.14], [1.45, 0.15, 0.12, 0.1, 0.09], [1.9, 0.1, 0.22, 0.07, 0.055], [2.3, 0.07, 0.2, 0.035, 0.025]], { k: 0.05, steps: 12 });
  // The upper jaw lifts; the lower one lies near the ground.
  b.tube('head', [[-0.95, 0.38, 0, 0.16, 0.2], [-1.15, 0.43, 0, 0.14, 0.2], [-1.4, 0.46, 0, 0.085, 0.13], [-1.7, 0.5, 0, 0.06, 0.1], [-1.95, 0.545, 0, 0.062, 0.095]], { k: 0.04, steps: 9 });
  b.tube('head', [[-1.98, 0.6, 0, 0.035, 0.06]], { k: 0.04 });
  b.tube('jaw', [[-0.98, 0.27, 0, 0.09, 0.17], [-1.25, 0.23, 0, 0.055, 0.14], [-1.6, 0.2, 0, 0.042, 0.095], [-1.9, 0.19, 0, 0.038, 0.075]], { k: 0.04, steps: 8 });
  // The gap between the jaws is half as much lower as the top jaw is, and that much narrower.
  body.tube('mouth', [[-1.14, 0.325, 0, 0.022, 0.19], [-1.5, 0.33, 0, 0.055, 0.16], [-2.1, 0.355, 0, 0.09, 0.16]].map(([x, y, z, r, w]) => { const drop = (y - top([x, y, z])[1]) / 2; return [x, y - drop, z, Math.max(0.012, r - drop), w]; }), { k: 0.012, cut: true, steps: 6 });
  for (const s of [1, -1]) {
    b.tube('head', [[-1.12, 0.565, s * 0.1, 0.055, 0.05]], { k: 0.035 }); b.eye('eye', b.outside([-1.125, 0.585, s * 0.11], [-0.35, 0.15, s * 0.92], -0.02), 0.042);
    b.tube('mouth', [[-2.03, 0.62, s * 0.03, 0.01, 0.01]], { k: 0.006, cut: true });
    for (let i = 0; i < 9; i++) { const q = i / 8, x = -1.28 - 0.68 * q, w = 0.118 - 0.035 * q; b.lock('tooth', [[x, 0.415 + 0.075 * q, s * w], [x, 0.375 + 0.075 * q, s * (w + 0.006)], [x + 0.005, 0.325 + 0.08 * q, s * (w + 0.004)]], 0.021, { flat: 1, root: 1, tip: 0.1, n: 7 }); if (i < 8) b.lock('tooth', [[x - 0.03, 0.235 - 0.02 * q, s * (w - 0.008)], [x - 0.03, 0.27 - 0.015 * q, s * (w - 0.003)], [x - 0.03, 0.31, s * (w - 0.006)]], 0.018, { flat: 1, root: 1, tip: 0.1, n: 7 }); }
    for (const [hx, kx, fx, z] of [[-0.62, -0.5, -0.72, 0.5], [0.42, 0.28, 0.42, 0.5]]) {
      b.tube('leg', [[hx, 0.3, s * 0.2, 0.13, 0.11], [kx, 0.27, s * 0.42, 0.085, 0.08]], { k: 0.05 }); b.tube('leg', [[kx, 0.26, s * 0.42, 0.08, 0.075], [fx, 0.07, s * z, 0.055, 0.06]], { k: 0.03 });
      for (let i = 0; i < 4; i++) { const a = (180 + s * (i - 1.3) * 24) * Math.PI / 180, C = Math.cos(a), S = -Math.sin(a); b.tube('leg', [[fx, 0.06, s * z, 0.045, 0.045], [fx + 0.2 * C, 0.03, s * z + 0.2 * S, 0.026, 0.026]], { k: 0.015 }); b.lock('claw', [[fx + 0.19 * C, 0.035, s * z + 0.19 * S], [fx + 0.24 * C, 0.03, s * z + 0.24 * S], [fx + 0.28 * C, 0.012, s * z + 0.28 * S]], 0.018, { flat: 1, root: 1, tip: 0.1, n: 6 }); }
    }
  }
  // Rows of bony points along the back and one crest along the tail.
  const spike = (x, z, h) => { const cy = x < 0.62 ? 0.32 : x < 1.45 ? 0.29 - 0.169 * (x - 0.62) : 0.15 - 0.105 * (x - 1.45), r = b.outside([x, cy, z], [0, 1, 0], -0.012); b.lock('point', [r, [r[0] + 0.02, r[1] + h * 0.6, r[2]], [r[0] + 0.055, r[1] + h, r[2]]], h * 0.72, { flat: 0.6, root: 1, tip: 0.1, n: 6 }); };
  for (let i = 0; i < 12; i++) for (const z of [-0.18, -0.06, 0.06, 0.18]) spike(-0.75 + i * 0.12, z * (i < 2 || i > 9 ? 0.8 : 1), 0.055);
  for (let i = 0; i < 12; i++) { const x = 0.75 + i * 0.12, z = x < 1.0 ? 0.03 * (x - 0.62) / 0.38 : x < 1.45 ? 0.03 + 0.09 * (x - 1) / 0.45 : x < 1.9 ? 0.12 + 0.1 * (x - 1.45) / 0.45 : 0.22; spike(x, z, 0.085 - 0.003 * i); }
  return body;
}
export const mats = { skin: { color: '#4a7a32', gloss: 0.35 }, pale: { color: '#b9b478', gloss: 0.3 }, dark: { color: '#2c4c22', gloss: 0.35 }, mouth: { color: '#b0524e', gloss: 0.4 }, tooth: { color: '#efe9d6', gloss: 0.6 }, eye: { color: '#120d06', gloss: 0.97 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'tooth' || name === 'mouth') return name;
  if (name === 'claw') return ['dark', 0.7];
  if (name === 'point') return ['dark', 1.25];
  const s = 1 + 0.13 * Math.sin(p[0] * 62) * Math.sin(p[2] * 62 + p[1] * 50);
  if (name === 'jaw') return ['pale', s];
  if (name === 'body' && up > 0.55) return ['pale', s];
  if (name === 'body' && Math.sin(p[0] * 13 + 0.6) > 0.55 && up < 0.35) return ['dark', 1.3 * s];
  return ['skin', s];
}
export const creature = { view: { from: [-5.2, 3.4, 8.6], to: [0.12, 0.26, 0.05], fov: 19.5, size: 1050 }, motion: { seconds: 3, frames: 24 }, still: 0, step: 0.05, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.0135 };
