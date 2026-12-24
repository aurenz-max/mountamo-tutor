/** An eastern bluebird standing, facing left: blue back, rust-red breast, white belly. One unit is about 12 cm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';
import { unit } from '../../kit/solids.mjs';

export function build(t = 0) {
  const b = new Body(), dip = Math.sin(Math.PI * clamp((t - 0.45) / 0.3)) ** 2, look = 0.05 * Math.sin(TAU * t), dy = -0.02 * dip;
  b.tube('body', [[-0.22, 0.66 + dy, 0, 0.17, 0.155], [-0.12, 0.55 + dy, 0, 0.235, 0.205], [0.03, 0.46 + dy, 0, 0.225, 0.2], [0.2, 0.38 + dy, 0, 0.155, 0.145], [0.33, 0.32 + dy, 0, 0.075, 0.08]], { k: 0.05, steps: 8 });
  const h = (f, u, z = 0) => [-0.24 - f, 0.84 + dy * 1.5 + u, z + look * f];
  b.tube('head', [[...h(-0.03, -0.09), 0.145, 0.14], [...h(0.0, 0.0), 0.15, 0.142], [...h(0.075, 0.0), 0.115, 0.108]], { k: 0.05 });
  b.tube('beak', [[...h(0.165, -0.005), 0.032, 0.034], [...h(0.225, -0.014), 0.018, 0.018], [...h(0.275, -0.026), 0.004, 0.005]], { k: 0.012 });
  b.tube('beak', [[...h(0.16, -0.03), 0.016, 0.026], [...h(0.225, -0.036), 0.007, 0.01]], { k: 0.005 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside(h(0.075, 0.02, s * 0.07), [-0.4, 0.08, s * 0.9], -0.014), 0.03);
    const z = s * 0.085, hip = [-0.0, 0.3 + dy], foot = [-0.06, 0.02];
    b.tube('body', [[hip[0] + 0.02, hip[1] + 0.06, z, 0.09, 0.07], [0.005, 0.2 + dy * 0.6, z, 0.03, 0.03]], { k: 0.05 });
    b.tube('leg', [[0.005, 0.2 + dy * 0.6, z, 0.017, 0.017], [-0.02, 0.11, z, 0.0135, 0.0135], [...foot, z, 0.015, 0.015]], { k: 0.01 });
    for (const [a, l] of [[-0.45, 0.12], [0, 0.14], [0.45, 0.12], [Math.PI, 0.1]]) b.tube('leg', [[...foot, z, 0.013, 0.013], [foot[0] - l * 0.55 * Math.cos(a), 0.022, z + l * 0.55 * Math.sin(a) * s, 0.012, 0.012], [foot[0] - l * Math.cos(a), 0.01, z + l * Math.sin(a) * s, 0.006, 0.006]], { k: 0.008 });
    // The folded wing: a smooth shoulder, then rows of feathers, the longest reaching the tail.
    b.tube('wing', [[-0.15, 0.62 + dy, s * 0.165, 0.09, 0.05], [0.0, 0.54 + dy, s * 0.195, 0.12, 0.04], [0.15, 0.45 + dy, s * 0.16, 0.08, 0.035]], { k: 0.02 });
    for (const [row, n, len] of [[0, 8, 0.36], [1, 8, 0.2], [2, 7, 0.13]]) for (let i = 0; i < n; i++) {
      const q = i / (n - 1), x = mix(-0.07 - 0.03 * row, 0.13 - 0.03 * row, q), y = mix(0.43 + 0.055 * row, 0.52 + 0.04 * row, q) - 0.06 * q + dy, d = unit([1, -0.5 + 0.12 * (1 - q), -s * (0.16 + 0.1 * q)]);
      b.feather(row ? 'cover' : 'quill', [x, y, s * (0.215 - 0.04 * q + 0.006 * row)], d, unit([0.2, 0.35, s]), len * mix(0.72, 1, q), 0.036 - 0.003 * row, { bend: -0.02, rows: 9 });
    }
  }
  for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 4, flick = 0.12 * dip; b.feather('tail', [0.27, 0.355 + dy, s * (0.012 + 0.022 * q)], unit([1, -0.42 + flick, s * 0.09 * q]), unit([0.42, 1, s * 0.25]), 0.4 - 0.03 * q, 0.04, { rows: 9 }); }
  return b;
}

export const mats = { blue: { color: '#1c5296', gloss: 0.4 }, rust: { color: '#b0522a', gloss: 0.12 }, white: { color: '#cfcbc2', gloss: 0.1 }, beak: { color: '#25221f', gloss: 0.5 }, leg: { color: '#2b2523', gloss: 0.4 }, eye: { color: '#080606', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'beak' || name === 'leg') return name;
  const rim = clamp((Math.abs(up) - 0.6) * 2.5);
  if (name === 'quill') return ['blue', 0.62 + 0.25 * u + 0.3 * rim];
  if (name === 'tail') return ['blue', 0.75 + 0.3 * rim];
  if (name === 'cover') return ['blue', 0.85 + 0.2 * u + 0.25 * rim];
  if (name === 'wing') return ['blue', 1.05];
  // Under the folded wing it is blue. Rust from the throat down the breast and sides, white under the tail, blue on the back.
  if (p[1] > Math.min(0.765, 0.55 - 0.72 * p[0]) || (p[0] > 0.0 && p[1] > 0.33 && Math.abs(p[2]) > 0.12)) return ['blue', 1.08];
  return (p[1] < 0.36 - 0.25 * p[0] && p[0] > -0.12) || p[0] > 0.18 ? ['white', 1] : ['rust', 1.05];
}
export const creature = { view: { from: [-4.0, 1.9, 6.6], to: [0.03, 0.5, 0], fov: 10.5, size: 1000 }, motion: { seconds: 2.2, frames: 20 }, still: 0.1, step: 0.055, fill: 0.24, build, mats, paint, base: 'blue', cell: 0.0062 };
export { views } from './views.mjs';
