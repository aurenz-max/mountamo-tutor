/** A seven-spot ladybug walking to the left, three legs at a time. One unit is about 7 mm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

/** Six legs, each given as [where it joins the body, where its foot stands]. Three hold the bug up while the other three step. */
export function walk(b, t, dy, at, { reach = 1, thick = 1, knees = 0.2, hips = [0.13, 0.24] } = {}) {
  for (const s of [1, -1]) {
    at.forEach(([hx, fx], i) => { // each foot moves with the two that stand opposite it
      const q = (((t + ((i + (s > 0 ? 0 : 1)) % 2) * 0.5) % 1) + 1) % 1, air = q > 0.55, k = air ? (q - 0.55) / 0.45 : q / 0.55, x = fx + (air ? mix(0.08, -0.08, ease(k)) : mix(-0.08, 0.08, k)), up = air ? 0.07 * Math.sin(Math.PI * k) : 0;
      const hip = [hx, hips[0] + dy, s * hips[1]], knee = [mix(hx, x, 0.55), knees + up * 0.8, s * 0.47 * reach], ankle = [mix(hx, x, 0.92), 0.05 + up, s * 0.57 * reach], foot = [x - 0.02, 0.012 + up, s * 0.625 * reach];
      b.tube('limb', [[...hip, 0.036 * thick, 0.036 * thick], [...knee, 0.027 * thick, 0.027 * thick]], { k: 0.012 }); b.tube('limb', [[...knee, 0.023 * thick, 0.023 * thick], [...ankle, 0.017 * thick, 0.017 * thick]], { k: 0.01 }); b.tube('limb', [[...ankle, 0.0135, 0.0135], [...foot, 0.0125, 0.0125]], { k: 0.008 });
    });
  }
}

export function build(t = 0) {
  const b = new Body(), dy = 0.006 * Math.cos(2 * TAU * t), P = (x, y, z, r, w) => [x, y + dy, z, r, w];
  b.dy = dy;
  b.tube('shell', [P(-0.33, 0.235, 0, 0.17, 0.25), P(-0.2, 0.25, 0, 0.25, 0.36), P(0.02, 0.26, 0, 0.295, 0.42), P(0.22, 0.25, 0, 0.265, 0.385), P(0.4, 0.22, 0, 0.175, 0.26), P(0.49, 0.19, 0, 0.08, 0.13)], { k: 0.02, steps: 12 });
  b.tube('under', [P(-0.3, 0.13, 0, 0.07, 0.24), P(0.05, 0.12, 0, 0.09, 0.33), P(0.35, 0.13, 0, 0.06, 0.2)], { k: 0.01 });
  b.tube('collar', [P(-0.36, 0.22, 0, 0.155, 0.235), P(-0.44, 0.205, 0, 0.13, 0.205), P(-0.49, 0.195, 0, 0.09, 0.15)], { k: 0.012, steps: 6 });
  b.tube('head', [P(-0.51, 0.18, 0, 0.09, 0.125), P(-0.57, 0.165, 0, 0.072, 0.1)], { k: 0.012 });
  b.tube('head', [P(-0.625, 0.135, 0, 0.03, 0.05)], { k: 0.02 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([-0.555, 0.2 + dy, s * 0.07], [-0.4, 0.2, s * 0.9], -0.012), 0.032);
    const w = 0.03 * Math.sin(TAU * t + s);
    b.lock('limb', [[-0.61, 0.17 + dy, s * 0.06], [-0.68, 0.2 + dy, s * (0.11 + w)], [-0.74, 0.175 + dy, s * (0.15 + w)]], 0.0105, { flat: 1, root: 0.8, tip: 1, n: 9 });
    b.tube('limb', [[-0.73, 0.178 + dy, s * (0.143 + w), 0.014, 0.014], [-0.755, 0.168 + dy, s * (0.158 + w), 0.017, 0.017]], { k: 0.005 });
  }
  walk(b, t, dy, [[-0.3, -0.42], [-0.05, -0.03], [0.17, 0.36]]);
  return b;
}

/** One spot across the front of the seam and three on each side: x, then distance out from the seam. */
const SPOTS = [[-0.29, 0, 0.088], [-0.1, 0.2, 0.074], [0.1, 0.345, 0.07], [0.26, 0.17, 0.078]];
export const mats = { red: { color: '#a81c0e', gloss: 0.72 }, black: { color: '#131216', gloss: 0.66 }, white: { color: '#cfc8b8', gloss: 0.4 } };
export function paint(name, u, up, side, p, body) {
  const z = Math.abs(p[2]);
  if (name === 'shell') {
    if (z < 0.0065) return ['black', 0.8];
    const lift = p[1] - body.dy, spot = SPOTS.some(([x, out, r]) => { const y = 0.26 + 0.29 * Math.sqrt(Math.max(0, 1 - (out / 0.42) ** 2 - ((x - 0.02) / 0.6) ** 2)); return Math.hypot(p[0] - x, z - out, (lift - y) * 0.7) < r; });
    if (spot) return 'black';
    return Math.hypot((p[0] + 0.445) / 0.05, (z - 0.1) / 0.06) < 1 ? 'white' : 'red';
  }
  if (name === 'collar') return z > 0.135 && p[0] < -0.39 ? 'white' : 'black';
  if (name === 'head') return Math.abs(z - 0.062) < 0.016 && p[1] > 0.2 && p[0] < -0.54 ? 'white' : 'black';
  return ['black', name === 'eye' ? 1 : 1.2];
}
export const creature = { view: { from: [-4.4, 3.1, 5.4], to: [-0.08, 0.2, 0], fov: 12.5, size: 1000 }, motion: { seconds: 0.7, frames: 20 }, still: 0.15, step: 0.05, fill: 0.24, build, mats, paint, base: 'red', cell: 0.0068 };
export { views } from './views.mjs';
