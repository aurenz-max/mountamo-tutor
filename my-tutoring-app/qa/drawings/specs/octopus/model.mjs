/** A common octopus resting on the sea floor, facing left. One unit is about 25 cm. */
import { Body } from '../../kit/flesh.mjs';
import { add, cross, sub, unit } from '../../kit/solids.mjs';
import { along } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), puff = 1 + 0.035 * Math.sin(TAU * t), sway = 0.025 * Math.sin(TAU * t), P = (x, y, z, r, w) => [x, y, z + sway * y, r, w];
  // The big soft bag behind the eyes holds all of its organs.
  b.tube('bag', [P(-0.16, 0.36, 0, 0.16, 0.17), P(-0.08, 0.5, 0, 0.18, 0.185), P(0.06, 0.68, 0, 0.225 * puff, 0.235 * puff), P(0.22, 0.86, 0, 0.225 * puff, 0.235 * puff), P(0.34, 1.0, 0, 0.15 * puff, 0.155 * puff), P(0.39, 1.06, 0, 0.07, 0.07)], { k: 0.07, steps: 9 });
  b.tube('web', [P(-0.1, 0.14, 0, 0.14, 0.28), P(-0.12, 0.28, 0, 0.17, 0.2)], { k: 0.1 });
  b.tube('bag', [P(0.06, 0.4, 0.17, 0.05, 0.05), P(0.0, 0.36, 0.25, 0.034, 0.034)], { k: 0.04 }); // the spout it swims with
  for (const s of [1, -1]) {
    b.tube('bag', [P(-0.19, 0.5, s * 0.12, 0.085, 0.07)], { k: 0.05 });
    b.eye('eye', b.outside([-0.215, 0.525, s * 0.14 + sway * 0.5], [-0.45, 0.25, s * 0.86], -0.03), 0.05);
  }
  // Eight arms spread over the ground, each with two rows of suckers underneath, and the tips curl.
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) / 8) * TAU + 0.12 * Math.sin(i * 2.3), L = [0.98, 0.86, 0.9, 1.0, 0.95, 0.88, 0.92, 0.9][i], turn = [1, -1, 1, 1, -1, -1, 1, -1][i], ph = i * 0.9, pts = [];
    for (let j = 0; j <= 10; j++) {
      const q = j / 10, r = 0.1 + L * (q < 0.72 ? q : 0.72 + 0.13 * Math.sin((q - 0.72) * 5.6)), bend = turn * (0.55 * q * q + 1.2 * Math.max(0, q - 0.62) ** 1.3) + 0.13 * q * Math.sin(TAU * t - 3.4 * q + ph), A = a + bend, R = 0.115 * (1 - q) ** 0.85 + 0.012;
      pts.push([-0.08 + r * Math.cos(A), Math.max(R * 0.92, 0.17 * (1 - q) ** 3) + 0.3 * Math.max(0, q - 0.66) ** 1.15 * (1 + 0.25 * Math.sin(TAU * t + ph)), r * Math.sin(A) * 0.94, R, R]);
    }
    b.tube('arm', pts, { k: 0.05, steps: 5 });
    const line = along(pts, 30);
    for (let j = 7; j < 29; j++) for (const w of [1, -1]) {
      const c = line[j], d = unit(sub(line[Math.min(29, j + 1)], line[j - 1])), sideways = unit(cross(d, [0, 1, 0])), down = unit(cross(sideways, d)), n = unit(add(add([0, 0, 0], down, down[1] > 0 ? -0.55 : 0.55), sideways, w * 0.83)), r = c[3];
      b.eye('sucker', add([c[0], c[1], c[2]], n, r * 0.93), r * 0.27);
    }
  }
  return b;
}

export const mats = { skin: { color: '#9a4a2c', gloss: 0.4 }, pale: { color: '#c79a7c', gloss: 0.4 }, eye: { color: '#a88c3c', gloss: 0.95 }, dark: { color: '#120d0c', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'sucker') return 'pale';
  if (name === 'eye') { const e = body.eyes.filter((q) => q.r > 0.045).reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)); return Math.abs(p[1] - e.at[1] - 0.006) < 0.0135 ? 'dark' : Math.hypot(p[0] - e.at[0] + 0.02, p[1] - e.at[1]) > 0.044 ? ['dark', 1.5] : 'eye'; } // the pupil is a bar
  const q = [p[0] * 9, p[1] * 9, p[2] * 9], blotch = Math.sin(q[0] * 1.7 + 1.5 * Math.sin(q[1] * 1.3)) * Math.sin(q[1] * 1.6 + q[2] * 1.4 + 1.5 * Math.sin(q[2] * 1.1)), wart = Math.sin(q[0] * 8 + 2 * Math.sin(q[2] * 3)) * Math.sin(q[1] * 8 + 2 * Math.sin(q[0] * 3)) * Math.sin(q[2] * 8 + 1);
  return ['skin', (1 + 0.24 * blotch + 0.3 * Math.max(0, wart)) * (1 + 0.35 * clamp(-up) * (name === 'arm' ? 1 : 0)) * (name === 'bag' ? 1.05 - 0.15 * ease(clamp((p[1] - 0.7) / 0.3)) : 1)];
}
export const creature = { view: { from: [-4.2, 2.6, 6.4], to: [0.0, 0.42, 0], fov: 17.5, size: 1000 }, motion: { seconds: 2.6, frames: 20 }, still: 0.15, step: 0.055, fill: 0.26, build, mats, paint, base: 'skin', cell: 0.0092 };
export { views } from './views.mjs';
