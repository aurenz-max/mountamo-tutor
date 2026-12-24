/** An emperor penguin waddling to the left. About life size, 1.1 m tall. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

const DOWN = 0.62, STRIDE = 0.17;
export function build(t = 0) {
  const b = new Body(), roll = Math.sin(TAU * (t - 0.05)), tip = 0.1 * roll, sway = 0.035 * roll, dy = 0.008 * Math.cos(2 * TAU * t);
  /** The whole bird rocks over the foot that is down. */
  const R = (x, y, z) => [x, y + dy + tip * z, z + sway - tip * (y - 0.4)], P = (x, y, z, r, w) => [...R(x, y, z), r, w];
  b.tip = tip; b.sway = sway;
  b.tube('body', [P(0.09, 0.13, 0, 0.13, 0.15), P(0.05, 0.27, 0, 0.215, 0.215), P(0.0, 0.48, 0, 0.235, 0.232), P(-0.015, 0.68, 0, 0.195, 0.2), P(-0.015, 0.83, 0, 0.13, 0.138), P(-0.025, 0.95, 0, 0.098, 0.096)], { k: 0.05, steps: 10 });
  b.tube('head', [P(0.0, 0.99, 0, 0.102, 0.095), P(-0.065, 1.015, 0, 0.1, 0.09), P(-0.13, 1.01, 0, 0.066, 0.06)], { k: 0.05, steps: 7 });
  b.tube('beak', [P(-0.16, 1.012, 0, 0.034, 0.03), P(-0.25, 0.998, 0, 0.02, 0.017), P(-0.335, 0.962, 0, 0.007, 0.007)], { k: 0.02, steps: 7 });
  b.tube('bill', [P(-0.16, 0.985, 0, 0.018, 0.024), P(-0.25, 0.972, 0, 0.012, 0.0145), P(-0.315, 0.953, 0, 0.004, 0.005)], { k: 0.006, steps: 6 });
  b.tube('tail', [P(0.2, 0.15, 0, 0.05, 0.09), P(0.3, 0.05, 0, 0.018, 0.06)], { k: 0.04 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside(R(-0.085, 1.035, s * 0.05), [-0.25, 0.05, s * 0.96], -0.011), 0.0155);
    // Stiff flippers, held a little out for balance.
    const out = 0.04 + 0.05 * (1 + Math.sin(TAU * t + (s > 0 ? 0 : Math.PI))) / 2, sw = 0.05 * Math.sin(TAU * (t + (s > 0 ? 0.1 : 0.6)));
    b.loft('flipper', Array.from({ length: 22 }, (_, i) => { const q = i / 21, w = 0.078 * Math.sqrt(1 - clamp((q - 0.62) / 0.385) ** 2) * (0.62 + 0.38 * ease(clamp(q * 3.2))) + 0.001, c = [0.01 + 0.09 * q * q + sw * q, 0.79 - 0.44 * q, s * (0.165 + 0.06 * Math.sin(q * 2.2) + out * q)]; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU; return R(c[0] + w * Math.sin(a) + 0.02 * q, c[1] + w * Math.sin(a) * 0.12, c[2] + s * 0.021 * (1 - 0.6 * q) * Math.cos(a)); }); }));
    const q = (((t - (s > 0 ? 0 : 0.5)) % 1) + 1) % 1, air = q >= DOWN, k = air ? (q - DOWN) / (1 - DOWN) : q / DOWN, x = air ? mix(STRIDE / 2, -STRIDE / 2, ease(k)) : mix(-STRIDE / 2, STRIDE / 2, k), up = air ? 0.05 * Math.sin(Math.PI * k) : 0, turn = air ? 0.35 * Math.sin(Math.PI * k) : 0, z = s * 0.115 + sway * 0.2, f = [0.03 + x, 0.045 + up, z];
    b.tube('body', [P(0.05, 0.17, s * 0.105, 0.1, 0.09), [f[0] + 0.025, f[1] + 0.055, z, 0.056, 0.055]], { k: 0.05 });
    b.tube('foot', [[f[0] + 0.03, f[1] + 0.01, z, 0.042, 0.045], [f[0] - 0.05, f[1] - 0.012 - 0.05 * turn, z, 0.03, 0.06]], { k: 0.03 });
    for (const a of [-0.42, 0, 0.42]) { const l = 0.165, tipz = z + Math.sin(a) * l * 0.95, tx = f[0] - 0.02 - Math.cos(a) * l, ty = Math.max(0.014, f[1] - 0.028 - l * 0.5 * turn); b.tube('foot', [[f[0] - 0.04, f[1] - 0.012 - 0.04 * turn, mix(z, tipz, 0.35), 0.026, 0.026], [tx, ty, tipz, 0.017, 0.018]], { k: 0.022 }); b.tube('claw', [[tx - 0.008, ty + 0.002, tipz, 0.0095, 0.0085], [tx - 0.042, Math.max(0.006, ty - 0.01), tipz + Math.sin(a) * 0.03, 0.003, 0.003]], { k: 0.005 }); }
  }
  return b;
}

export const mats = { black: { color: '#1b1e25', gloss: 0.4 }, back: { color: '#3d4553', gloss: 0.3 }, white: { color: '#cdcbc4', gloss: 0.22 }, gold: { color: '#c98a1e', gloss: 0.25 }, cream: { color: '#cbb173', gloss: 0.22 }, foot: { color: '#2b292c', gloss: 0.4 }, eye: { color: '#0d0a08', gloss: 0.97 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return name;
  if (name === 'beak' || name === 'bill') return ['black', 1.2];
  if (name === 'foot' || name === 'claw') return ['foot', name === 'claw' ? 0.6 : 1 + 0.12 * Math.sin(p[0] * 170) * Math.sin(p[2] * 170)];
  // Undo the rocking, so the markings stay put on the bird.
  const y = p[1] - body.tip * p[2], z = Math.abs(p[2] - body.sway + body.tip * (p[1] - 0.4)), x = p[0], quill = 1 + 0.07 * Math.sin(y * 120 + 2 * Math.sin(x * 40 + z * 40)) * Math.sin((x + z) * 90);
  if (name === 'flipper') return up < -0.25 && u > 0.12 ? ['white', 0.85] : ['back', 0.85 * quill];
  if (name === 'tail') return ['back', 0.8];
  if (name === 'head' || y > 0.93) { const d = Math.hypot((x - 0.012) / 0.052, (y - 0.945) / 0.075); return d < 1 && z > 0.03 ? ['gold', 1.1 - 0.15 * d] : 'black'; }
  const edge = x - (-0.02 + 0.035 * Math.sin((y - 0.3) * 6)) - 0.02 * clamp((0.3 - y) / 0.15), neck = clamp((y - 0.72) / 0.2);
  if (edge < -0.0 - 0.02 * neck) { if (y > 0.83 && y - 0.6 * (x + 0.1) > 0.885) return 'black'; return y > 0.66 ? (y > 0.81 ? ['gold', 1.05] : y > 0.765 ? ['cream', 0.95 + 4 * (0.81 - y)] : ['white', 1 - 0.8 * Math.max(0, y - 0.7)]) : ['white', quill * 0.5 + 0.5]; }
  return edge < 0.028 ? ['black', 1.1] : ['back', quill];
}
export const creature = { view: { from: [-5.6, 1.7, 5.8], to: [-0.01, 0.55, 0], fov: 9.8, size: 1000 }, motion: { seconds: 0.9, frames: 20 }, still: 0.3, step: 0.05, fill: 0.26, build, mats, paint, base: 'back', cell: 0.0066 };
export { views } from './views.mjs';
