/** A scarlet macaw on a branch, facing left. One unit is about 45 cm. */
import { unit } from '../../kit/solids.mjs';
import { Body, hair } from '../../kit/flesh.mjs';
import { about, moved } from '../../kit/critters.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

/** It talks: the beak opens three times while the head nods. */
export function build(t = 0) {
  const nod = 7 * Math.sin(TAU * t), open = 16 * Math.sin(1.5 * TAU * t) ** 2;
  const move = (p, name) => { if (['quill', 'mid', 'cover', 'wing', 'tail', 'leg', 'foot', 'bough'].includes(name)) return p; return about(name === 'jaw' ? about(p, [-0.32, 1.1], open) : p, [-0.17, 0.95], nod * ease(clamp((p[1] - 0.86) / 0.2))); };
  const body = new Body(), b = moved(body, move);
  body.floating = true;
  b.tube('body', [[-0.17, 1.0, 0, 0.13, 0.12], [-0.12, 0.84, 0, 0.19, 0.17], [-0.02, 0.64, 0, 0.2, 0.18], [0.08, 0.44, 0, 0.15, 0.14], [0.15, 0.3, 0, 0.09, 0.09]], { k: 0.05, steps: 9 });
  b.tube('head', [[-0.17, 1.02, 0, 0.135, 0.125], [-0.19, 1.14, 0, 0.145, 0.13], [-0.25, 1.17, 0, 0.12, 0.11]], { k: 0.04, steps: 7 });
  b.tube('beak', [[-0.33, 1.19, 0, 0.085, 0.055], [-0.42, 1.18, 0, 0.074, 0.046], [-0.485, 1.12, 0, 0.05, 0.034], [-0.5, 1.045, 0, 0.026, 0.02], [-0.485, 0.985, 0, 0.007, 0.007]], { k: 0.01, steps: 9 });
  b.tube('jaw', [[-0.33, 1.09, 0, 0.045, 0.045], [-0.41, 1.07, 0, 0.032, 0.03], [-0.44, 1.095, 0, 0.012, 0.014]], { k: 0.008, steps: 6 });
  for (const s of [1, -1]) {
    b.tube('mask', [[-0.27, 1.16, s * 0.088, 0.07, 0.03]], { k: 0.012 });
    b.eye('eye', b.outside([-0.265, 1.185, s * 0.1], [-0.2, 0.05, s], -0.014), 0.024);
    b.tube('wing', [[-0.1, 0.92, s * 0.15, 0.1, 0.05], [-0.01, 0.74, s * 0.185, 0.14, 0.045], [0.1, 0.52, s * 0.15, 0.1, 0.035]], { k: 0.02 });
    for (const [row, n, len, x0, y0] of [[0, 9, 0.56, 0.0, 0.62], [1, 9, 0.24, -0.06, 0.74], [2, 8, 0.16, -0.12, 0.87]]) for (let i = 0; i < n; i++) { const q = i / (n - 1), x = x0 - 0.09 + 0.24 * q, y = y0 - 0.02 + 0.07 * q, d = unit([0.55 - 0.1 * q, -1, -s * 0.12]); b.feather(['quill', 'mid', 'cover'][row], [x, y, s * (0.215 - 0.03 * q + 0.008 * row)], d, unit([0.25, 0.1, s]), len * (0.82 + 0.18 * q), 0.042, { bend: -0.02, rows: 9 }); }
    b.tube('leg', [[-0.0, 0.42, s * 0.09, 0.08, 0.07], [-0.03, 0.31, s * 0.095, 0.04, 0.04]], { k: 0.03 });
    for (const [a, l] of [[-0.35, -1], [0.3, -1], [0, 1]]) b.tube('foot', [[-0.03, 0.3, s * 0.095, 0.024, 0.024], [-0.03 + l * 0.07, 0.285, s * 0.095 + a * 0.12, 0.022, 0.02], [-0.03 + l * 0.115, 0.23, s * 0.095 + a * 0.16, 0.012, 0.012]], { k: 0.01 });
  }
  for (let i = 0; i < 11; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 5; b.feather('tail', [0.13, 0.36, s * (0.01 + 0.03 * q)], unit([0.42, -1, s * 0.05 * q]), unit([1, 0.42, s * 0.25]), 1.0 - 0.45 * q, 0.045, { rows: 12, narrow: 0.4 }); }
  b.tube('bough', [[-0.02, 0.21, -0.75, 0.06, 0.06], [-0.03, 0.225, -0.2, 0.066, 0.066], [-0.03, 0.215, 0.3, 0.062, 0.062], [-0.05, 0.235, 0.8, 0.054, 0.054]], { k: 0.003, axis: [0, 1, 0], steps: 8 });
  return body;
}
export const mats = { red: { color: '#c01c1e', gloss: 0.3 }, yellow: { color: '#e0a81c', gloss: 0.3 }, blue: { color: '#1c58b8', gloss: 0.4 }, mask: { color: '#e2dacb', gloss: 0.2 }, beak: { color: '#cdbf9e', gloss: 0.5 }, dark: { color: '#26221f', gloss: 0.5 }, bough: { color: '#7a5230', gloss: 0.08 }, eye: { color: '#0a0706', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'mask') return name;
  if (name === 'beak') return u > 0.8 ? 'dark' : 'beak';
  if (name === 'jaw' || name === 'foot') return 'dark';
  if (name === 'bough') return ['bough', 1 + 0.2 * Math.sin(p[2] * 30 + up * 9)];
  const rim = 0.25 * clamp((Math.abs(up) - 0.6) * 2.5);
  if (name === 'quill') return ['blue', 0.75 + 0.2 * u + rim];
  if (name === 'mid') return ['yellow', 0.85 + 0.15 * u + rim * 0.5];
  if (name === 'tail') return ['red', 0.8 + 0.2 * u + rim];
  if (name === 'cover' || name === 'wing') return ['red', 0.85 + 0.15 * u + rim];
  return ['red', 1 + 0.06 * hair(p[0], p[1])];
}
export const creature = { view: { from: [-5.2, 2.0, 6.6], to: [0.1, 0.32, 0], fov: 14.2, size: 1000 }, motion: { seconds: 2.4, frames: 24 }, still: 0, step: 0.055, fill: 0.24, floating: true, build, mats, paint, base: 'red', cell: 0.0078 };
