/** A harbor seal resting on its belly with its head up, facing left. One unit is about 80 cm. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), br = 1 + 0.02 * Math.sin(TAU * t * 2), look = Math.sin(TAU * t), wag = 0.05 * Math.sin(TAU * t * 2), P = (x, y, z, r, w) => [x, y, z, r, w];
  b.tube('body', [P(-0.58, 0.44, 0, 0.17, 0.165), P(-0.46, 0.3, 0, 0.235, 0.225), P(-0.2, 0.245, 0, 0.245 * br, 0.29), P(0.12, 0.225, 0, 0.225 * br, 0.285), P(0.42, 0.175, 0, 0.17, 0.215), P(0.68, 0.115, 0, 0.105, 0.125), P(0.82, 0.085, 0, 0.065, 0.075)], { k: 0.08, steps: 11 });
  const o = [-0.72 - 0.01 * look, 0.62 + 0.012 * Math.sin(TAU * t * 2 - 0.5), 0.02 * look], H = frame(o, -4 + 3 * look, { yaw: 5 * look }), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.04, ...q });
  b.tube('body', [P(-0.56, 0.46, 0, 0.165, 0.16), [o[0] + 0.06, 0.57, o[2] * 0.7, 0.145, 0.145]], { k: 0.09, steps: 5 });
  T('head', [[-0.04, 0.0, 0, 0.142, 0.145], [0.05, 0.008, 0, 0.142, 0.15], [0.13, -0.012, 0, 0.105, 0.112]], { steps: 7 });
  T('head', [[0.15, -0.035, 0, 0.076, 0.082], [0.225, -0.05, 0, 0.052, 0.058]], { k: 0.05 });
  T('chin', [[0.12, -0.1, 0, 0.045, 0.06], [0.2, -0.105, 0, 0.033, 0.042]], { k: 0.03 });
  T('nose', [[0.272, -0.022, 0, 0.022, 0.028], [0.283, -0.036, 0, 0.015, 0.02]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('pad', [[0.2, -0.07, s * 0.038, 0.047, 0.045], [0.25, -0.066, s * 0.03, 0.037, 0.034]], { k: 0.018 });
    T('nostril', [[0.292, -0.022, s * 0.011, 0.011, 0.0045]], { k: 0.003, cut: true });
    b.eye('eye', b.outside(H(0.135, 0.03, s * 0.05), [-0.6, 0.12, s * 0.79], -0.016), 0.034);
    T('nostril', [[0.0, -0.005, s * 0.146, 0.009, 0.008]], { k: 0.006, cut: true }); // it has ear holes, not ears
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.17, r = b.outside(H(0.225 + 0.016 * (i % 2), -0.056 - 0.0085 * i, s * 0.05), [-0.2, 0, s], -0.002); b.lock('whisker', [r, [r[0] - 0.03, r[1] - 0.005 + a * 0.03, r[2] + s * 0.075], [r[0] + 0.0, r[1] - 0.05 + a * 0.11, r[2] + s * 0.16]], 0.0026, { n: 8, flat: 1, tip: 0.3, root: 1 }); }
    // Short front flippers with five claws, and back flippers held together behind.
    b.tube('body', [P(-0.36, 0.17, s * 0.2, 0.1, 0.07), P(-0.4, 0.075, s * 0.29, 0.055, 0.045)], { k: 0.05 });
    b.tube('flipper', [P(-0.4, 0.075, s * 0.29, 0.042, 0.062), P(-0.45, 0.035, s * 0.36, 0.026, 0.08), P(-0.5, 0.02, s * 0.42, 0.016, 0.075)], { k: 0.035, steps: 5 });
    for (let i = 0; i < 5; i++) { const q = (i - 2) / 2, x = -0.52 - 0.045 * (1 - q * q) + 0.02 * q, z = s * (0.425 + 0.055 * q); b.tube('flipper', [P(-0.46, 0.028, s * (0.37 + 0.045 * q), 0.019, 0.019), P(x, 0.017, z, 0.014, 0.0145)], { k: 0.014 }); b.lock('claw', [[x + 0.005, 0.021, z], [x - 0.022, 0.018, z + s * 0.004], [x - 0.04, 0.007, z + s * 0.006]], 0.0068, { flat: 1, n: 6, root: 1, tip: 0.15 }); }
    b.loft('fan', Array.from({ length: 16 }, (_, i) => { const q = i / 15, w = (0.035 + 0.085 * q ** 0.8) * Math.sqrt(1 - clamp((q - 0.86) / 0.145) ** 2) + 0.001; return Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * TAU, v = Math.cos(a), rib = 1 + 0.35 * Math.abs(Math.cos(v * 7)) * q; return [0.8 + 0.3 * q * (1 - 0.18 * (1 - v * v) * q), 0.085 + 0.06 * q + w * v + s * wag * q * 0.4, s * (0.035 + 0.03 * q + wag * q * 0.6) + 0.016 * (1 - 0.6 * q) * rib * Math.sin(a)]; }); }));
  }
  return b;
}

export const mats = { skin: { color: '#7f8890', gloss: 0.5 }, pale: { color: '#a9aeac', gloss: 0.45 }, dark: { color: '#22262b', gloss: 0.6 }, eye: { color: '#07080a', gloss: 0.98 }, whisker: { color: '#e2e2dc', gloss: 0.3 }, claw: { color: '#2a2725', gloss: 0.5 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'whisker' || name === 'claw') return name;
  if (name === 'nose' || name === 'nostril') return ['dark', name === 'nose' ? 1 : 0.4];
  if (name === 'pad' || name === 'chin') return ['pale', 1.05];
  if (name === 'flipper' || name === 'fan') return ['skin', name === 'fan' ? 0.7 + 0.15 * Math.cos(up * 14) : 0.75];
  const top = ease(clamp((p[1] - 0.13) / 0.25)), small = name === 'head' ? 0.7 : 1;
  const [x, y, z] = p.map((v) => v / small), spot = Math.sin(x * 41 + 2 * Math.sin(y * 19 + z * 7)) + Math.sin(y * 47 + 2 * Math.sin(z * 23 + x * 11)) + Math.sin(z * 43 + 2 * Math.sin(x * 17 + y * 5));
  return ['skin', (1.3 - 0.3 * top) * (1 - 0.58 * ease(clamp((spot - 0.75) / 0.5)) * (0.35 + 0.65 * top)) * (1 + 0.04 * Math.sin(p[0] * 120 + 4 * p[1]) * Math.sin(p[1] * 60))];
}
export const creature = { view: { from: [-4.8, 1.8, 6.4], to: [0.04, 0.32, 0], fov: 15, size: 1000 }, motion: { seconds: 2.6, frames: 20 }, still: 0.12, step: 0.055, fill: 0.26, build, mats, paint, base: 'skin', cell: 0.0082 };
export { views } from './views.mjs';
