/** A beagle puppy sitting, facing left. One unit is about 35 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, legs } from '../../kit/legs.mjs';
import { inFrame, lopEar, eyes, sole, about, moved } from '../../kit/critters.mjs';

/** It wags its tail fast, and its head bobs. */
export function build(t = 0) {
  const wag = Math.sin(3 * TAU * t), nod = Math.sin(TAU * t), move = (p, name) => (name === 'tail' ? [p[0], p[1], p[2] + 0.17 * clamp((p[0] - 0.42) / 0.27) ** 1.3 * wag] : name === 'leg' || name === 'foot' ? p : about(p, [-0.15, 0.78], 4 * nod * clamp((p[1] - 0.76) / 0.14)));
  const body = new Body(), b = moved(body, move);
  b.tube('body', [[0.3, 0.2, 0, 0.17, 0.17], [0.16, 0.3, 0, 0.24, 0.22], [-0.0, 0.47, 0, 0.22, 0.195], [-0.1, 0.62, 0, 0.18, 0.165], [-0.15, 0.78, 0, 0.135, 0.13]], { k: 0.06, steps: 10 });
  const H = frame([-0.2, 0.98], -9), T = inFrame(b, H, 0.04);
  T('head', [[-0.05, 0.01, 0, 0.2, 0.195], [0.05, 0.025, 0, 0.208, 0.2], [0.13, -0.005, 0, 0.165, 0.165]], { steps: 7 });
  T('muzzle', [[0.15, -0.07, 0, 0.115, 0.115], [0.25, -0.085, 0, 0.1, 0.1], [0.32, -0.088, 0, 0.075, 0.08]], { k: 0.04, steps: 7 });
  T('nose', [[0.375, -0.04, 0, 0.035, 0.046]], { k: 0.012 });
  for (const s of [1, -1]) {
    T('mouth', [[0.2, -0.14, s * 0.098, 0.005, 0.016], [0.29, -0.145, s * 0.075, 0.005, 0.016], [0.385, -0.125, s * 0.012, 0.005, 0.016]], { k: 0.006, cut: true });
    lopEar(b, H, s, { f: -0.03, u: 0.14, z: 0.13, long: 0.36, wide: 0.12, back: 0.02, off: 0.09 });
    // Front legs stand straight; the back ones fold under.
    b.tube('leg', [[-0.12, 0.55, s * 0.12, 0.1, 0.08], [-0.17, 0.32, s * 0.125, 0.068, 0.064], [-0.19, 0.1, s * 0.125, 0.058, 0.058]], { k: 0.05, steps: 6 });
    sole(b, [-0.17, 0.055, s * 0.125], 0.16, { r: 0.055, splay: 0.01 * s });
    b.tube('body', [[0.24, 0.24, s * 0.17, 0.19, 0.1], [0.08, 0.27, s * 0.2, 0.15, 0.085], [0.03, 0.14, s * 0.21, 0.09, 0.07]], { k: 0.05, steps: 6 });
    sole(b, [0.1, 0.055, s * 0.23], 0.24, { r: 0.052, splay: 0.03 * s });
  }
  eyes(b, H, [0.17, 0.035, 0.075], 0.036, [-0.6, 0.1, 0.8]);
  b.tube('tail', [[0.42, 0.18, 0, 0.055, 0.055], [0.56, 0.25, 0.02, 0.045, 0.045], [0.66, 0.4, 0.04, 0.034, 0.034], [0.69, 0.54, 0.05, 0.014, 0.014]], { k: 0.05, steps: 8 });
  return body;
}
export const mats = { white: { color: '#d8cfc0', gloss: 0.16 }, brown: { color: '#8a4a20', gloss: 0.2 }, dark: { color: '#1d1716', gloss: 0.6 }, eye: { color: '#1c0e07', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'nose') return 'dark';
  if (name === 'mouth') return ['dark', 0.85];
  const h = 1 + 0.06 * hair(p[0] + 0.4 * p[1], p[1] + 0.5 * p[2]);
  if (name === 'ear') return ['brown', 0.85 * h];
  if (name === 'muzzle' || name === 'leg' || name === 'foot') return ['white', h];
  if (name === 'tail') return u > 0.7 ? ['white', h] : ['brown', h];
  if (name === 'head') return Math.abs(p[2]) < 0.035 + 0.03 * clamp((1.08 - p[1]) / 0.1) ? ['white', h] : ['brown', h];
  const patch0 = p[0] + 0.5 * (p[1] - 0.45) + 0.02 * Math.sin(p[1] * 30);
  return patch0 > 0.08 && p[1] > 0.17 ? ['brown', h] : ['white', h];
}
export const creature = { view: { from: [-5.6, 2.0, 6.6], to: [0.1, 0.6, 0], fov: 10.8, size: 1000 }, motion: { seconds: 1.5, frames: 30 }, still: 0, step: 0.055, fill: 0.24, build, mats, paint, base: 'white', cell: 0.0078 };
