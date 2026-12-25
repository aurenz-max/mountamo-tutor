/** A golden hamster sitting up, facing left. One unit is about 10 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp } from '../../kit/legs.mjs';
import { inFrame, ear, eyes, sole, whiskers, about, moved } from '../../kit/critters.mjs';

/** It nibbles the seed: quick bites, with its cheeks and paws going too. */
export function build(t = 0) {
  const bite = Math.sin(4 * TAU * t), move = (p, name) => {
    if (name === 'seed' || name === 'arm' || (name === 'foot' && p[1] > 0.4)) return [p[0], p[1] + 0.016 * bite * clamp((-p[0] - 0.14) / 0.2), p[2]];
    const q = about(p, [-0.05, 0.72], 2.4 * bite * clamp((p[1] - 0.66) / 0.14));
    return name === 'cheek' ? [q[0], q[1], q[2] * (1 - 0.06 * bite)] : q;
  };
  const body = new Body(), b = moved(body, move);
  b.tube('body', [[0.24, 0.2, 0, 0.2, 0.22], [0.12, 0.32, 0, 0.3, 0.3], [-0.02, 0.5, 0, 0.285, 0.275], [-0.1, 0.68, 0, 0.23, 0.23]], { k: 0.06, steps: 10 });
  const H = frame([-0.16, 0.86], -8), T = inFrame(b, H, 0.05);
  T('head', [[-0.05, 0.0, 0, 0.215, 0.215], [0.06, 0.005, 0, 0.215, 0.215], [0.17, -0.03, 0, 0.15, 0.155], [0.25, -0.05, 0, 0.09, 0.1]], { steps: 7 });
  T('nose', [[0.325, -0.025, 0, 0.022, 0.028]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('cheek', [[0.08, -0.12, s * 0.14, 0.13, 0.11], [0.17, -0.11, s * 0.1, 0.09, 0.08]], { k: 0.05 });
    T('cheek', [[0.265, -0.09, s * 0.035, 0.05, 0.045]], { k: 0.025 });
    ear(b, H, s, { f: -0.03, u: 0.15, z: 0.12, tall: 0.16, wide: 0.085, out: 0.05, lean: 0.03 });
    b.tube('arm', [[-0.14, 0.58, s * 0.2, 0.09, 0.06], [-0.27, 0.52, s * 0.17, 0.055, 0.05], [-0.39, 0.57, s * 0.075, 0.036, 0.036]], { k: 0.03, steps: 6 });
    for (let i = 0; i < 3; i++) b.tube('foot', [[-0.4, 0.555 + i * 0.022, s * 0.07, 0.016, 0.016], [-0.445, 0.56 + i * 0.024, s * 0.055, 0.012, 0.012]], { k: 0.006 });
    b.tube('body', [[0.18, 0.2, s * 0.2, 0.17, 0.1], [0.02, 0.18, s * 0.23, 0.12, 0.08]], { k: 0.05 });
    sole(b, [0.0, 0.05, s * 0.22], 0.2, { r: 0.042, splay: 0.03 * s });
  }
  eyes(b, H, [0.15, 0.05, 0.09], 0.042, [-0.5, 0.15, 0.85]);
  whiskers(b, H, 0.27, -0.07, 0.03, 0.17);
  // A sunflower seed between its paws.
  b.loft('seed', Array.from({ length: 12 }, (_, i) => { const q = i / 11, r = 0.05 * Math.sin(Math.PI * (0.02 + 0.96 * q)) ** 0.8 * (1.2 - 0.5 * q); return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU; return [-0.44 + r * 0.6 * Math.cos(a) - 0.02 * q, 0.5 + 0.17 * q, r * Math.sin(a)]; }); }));
  b.tube('foot', [[0.42, 0.14, 0, 0.03, 0.03], [0.48, 0.13, 0, 0.018, 0.018]], { k: 0.02 });
  return body;
}
export const mats = { coat: { color: '#c07a30', gloss: 0.14 }, white: { color: '#dcd2c2', gloss: 0.12 }, skin: { color: '#cf9484', gloss: 0.3 }, seed: { color: '#2c2826', gloss: 0.4 }, eye: { color: '#0d0907', gloss: 0.97 }, whisker: { color: '#d8d0c4', gloss: 0.2 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'whisker') return name;
  if (name === 'seed') return ['seed', Math.sin(Math.atan2(side, up) * 5) > 0.55 ? 5 : 1];
  if (name === 'nose' || name === 'foot') return 'skin';
  const h = 1 + 0.08 * hair(p[1] + 0.3 * p[0], p[0] + p[2]);
  if (name === 'cheek') return ['white', h];
  if (name === 'ear') return up > 0.25 && u < 0.85 ? ['skin', 0.85] : ['coat', 0.9];
  if (name === 'body' && p[0] + 0.55 * (p[1] - 0.45) < -0.1 + 0.012 * Math.sin(p[1] * 60)) return ['white', h];
  if (name === 'head' && p[1] < 0.79) return ['white', h];
  return ['coat', h];
}
export const creature = { view: { from: [-5.2, 1.9, 6.8], to: [0.02, 0.56, 0], fov: 10.2, size: 1000 }, motion: { seconds: 1.2, frames: 24 }, still: 0, step: 0.055, fill: 0.24, build, mats, paint, base: 'coat', cell: 0.0076 };
