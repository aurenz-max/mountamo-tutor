/** A humpback whale swimming to the left. Its tail beats up and down, not side to side like a fish. One unit is about 7 m. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), wave = (x) => { const q = clamp((x + 1.05) / 2.2); return (0.02 + 0.2 * q ** 2.2) * Math.sin(TAU * (t - 0.42 * q)) - 0.02 * (1 - q) * Math.sin(TAU * t); }, slope = (x) => (wave(x + 0.02) - wave(x - 0.02)) / 0.04, P = (x, y, z, r, w) => [x, y + wave(x), z, r, w];
  b.floating = true; b.wave = wave;
  b.tube('body', [P(-1.04, 0.03, 0, 0.05, 0.09), P(-0.93, 0.045, 0, 0.115, 0.155), P(-0.7, 0.06, 0, 0.185, 0.215), P(-0.4, 0.05, 0, 0.255, 0.265), P(-0.08, 0.035, 0, 0.275, 0.28), P(0.24, 0.03, 0, 0.23, 0.225), P(0.54, 0.03, 0, 0.155, 0.14), P(0.82, 0.025, 0, 0.09, 0.07), P(1.02, 0.02, 0, 0.05, 0.036), P(1.12, 0.02, 0, 0.03, 0.022)], { k: 0.05, steps: 10 });
  b.tube('throat', [P(-1.03, -0.055, 0, 0.045, 0.09), P(-0.9, -0.09, 0, 0.09, 0.15), P(-0.66, -0.1, 0, 0.135, 0.195), P(-0.35, -0.09, 0, 0.15, 0.2), P(-0.05, -0.08, 0, 0.12, 0.17)], { k: 0.035, steps: 9 });
  b.tube('body', [P(0.3, 0.24, 0, 0.05, 0.035), P(0.41, 0.265, 0, 0.055, 0.018), P(0.48, 0.24, 0, 0.03, 0.012)], { k: 0.05 }); // the small fin on the hump
  for (const s of [1, -1]) {
    b.tube('mouth', [P(-1.06, -0.012, s * 0.07, 0.006, 0.02), P(-0.93, -0.005, s * 0.15, 0.006, 0.022), P(-0.74, 0.0, s * 0.212, 0.006, 0.022), P(-0.6, -0.06, s * 0.235, 0.006, 0.02)], { k: 0.008, cut: true });
    b.eye('eye', b.outside(P(-0.575, -0.005, s * 0.2).slice(0, 3), [0, -0.05, s], -0.008), 0.0165);
    for (const [x, y, z] of [[-0.98, 0.1, 0.05], [-0.9, 0.13, 0.03], [-0.82, 0.17, 0.05], [-0.88, 0.09, 0.12], [-0.76, 0.14, 0.13], [-0.7, 0.21, 0.05]]) { const c = b.outside(P(x, y, s * z).slice(0, 3), [-0.3, 0.8, s * 0.4], -0.004); b.tube('body', [[...c, 0.0125, 0.0125]], { k: 0.012 }); } // knobs on its snout
    // Very long front flippers with a bumpy front edge.
    const beat = 0.22 * Math.sin(TAU * t - 1.2);
    b.loft('flipper', Array.from({ length: 30 }, (_, i) => { const q = i / 29, w = 0.092 * (1 - 0.35 * q) * Math.sqrt(1 - clamp((q - 0.75) / 0.255) ** 2) * (0.75 + 0.25 * clamp(q * 5)) + 0.001, c = [-0.36 + 0.36 * q + 0.1 * q * q, -0.12 - (0.36 + beat * 0.7) * q + 0.1 * q * q, s * (0.17 + (0.48 - Math.abs(beat) * 0.2) * q)], th = 0.026 * (1 - 0.6 * q); return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, f = -Math.sin(a), knob = f > 0 ? 1 + 0.13 * Math.max(0, Math.sin(q * 27)) : 1; return [c[0] - w * f * knob * 0.93, c[1] + wave(-0.35) - w * f * 0.2 + th * Math.cos(a) * 0.8, c[2] - s * w * f * 0.3 * 0.5 + s * th * Math.cos(a) * 0.55]; }); }));
    // The flat tail flukes. They tilt against the water on each beat.
    const x0 = 1.07, pitch = slope(1.05) * 0.75 + 0.42 * Math.cos(TAU * (t - 0.42) + 0.4);
    b.loft('fluke', Array.from({ length: 24 }, (_, i) => { const q = i / 23, lead = -0.05 + 0.33 * q ** 1.5, back = 0.15 + 0.13 * q + 0.05 * Math.sin(q * 3.1) - 0.05 * Math.exp(-q * 14), tip = q > 0.88 ? (q - 0.88) / 0.12 : 0, f0 = mix(lead, 0.33, tip * 0.7), f1 = mix(back, 0.335, tip), z = 0.44 * q ** 0.95, droop = 0.05 * q * q * Math.sin(TAU * (t - 0.62)), th = 0.024 * (1 - q) + 0.0025; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, f = mix(f0, f1, 0.5 + 0.5 * Math.cos(a)), h = th * Math.sin(a); return [x0 + f * Math.cos(pitch) + h * Math.sin(pitch), 0.02 + wave(1.06) + f * Math.sin(pitch) + h - droop, s * z]; }); }));
  }
  return b;
}

export const mats = { skin: { color: '#2f3b49', gloss: 0.42 }, white: { color: '#b9c1c6', gloss: 0.35 }, dark: { color: '#0e1217', gloss: 0.5 }, eye: { color: '#0a0a0c', gloss: 0.97 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'mouth') return ['dark', 1];
  const y = p[1] - body.wave(p[0]), mottle = 1 + 0.12 * Math.sin(p[0] * 13 + 2 * Math.sin(p[2] * 9)) * Math.sin(y * 17 + 2 * Math.sin(p[0] * 7)) + 0.05 * Math.sin(p[0] * 71 + 3 * Math.sin(y * 40)) * Math.sin(y * 90);
  const groove = 1 - 0.55 * Math.max(0, Math.sin(Math.atan2(p[2], -(y - 0.05)) * 26)) ** 3; // the pleats let its throat swell when it feeds
  if (name === 'throat') return (y < -0.09 + 0.03 * Math.sin(p[0] * 9) + 0.012 * Math.sin(p[0] * 47) ? ['white', groove * mottle] : ['skin', groove * mottle * 1.1]);
  if (name === 'flipper') { const e = 0.5 + 0.5 * Math.sin(u * 23 + side * 3); return up < -0.12 && u > 0.08 ? ['white', mottle * (0.85 + 0.15 * e)] : ['skin', mottle * 1.15]; }
  if (name === 'fluke') return ['skin', mottle * 1.1];
  return ['skin', mottle * (1 + 0.25 * clamp(-up))];
}
export const creature = { view: { from: [-4.6, 3.3, 6.2], to: [0.08, -0.03, 0], fov: 17.5, size: 1000 }, motion: { seconds: 3.2, frames: 24 }, still: 0.62, step: 0.055, floating: true, fill: 0.3, build, mats, paint, base: 'skin', cell: 0.0092 };
export { views } from './views.mjs';
