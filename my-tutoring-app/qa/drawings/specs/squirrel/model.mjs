/** A red-brown squirrel sitting up, facing left, and nibbling an acorn. One unit is about 20 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), nib = 0.008 * Math.sin(TAU * t * 5), breath = 1 + 0.02 * Math.sin(TAU * t * 2), P = (x, y, z, r, w) => [x, y, z, r, w];
  b.tube('body', [P(0.24, 0.19, 0, 0.14, 0.15), P(0.12, 0.3, 0, 0.205 * breath, 0.2), P(-0.0, 0.47, 0, 0.19 * breath, 0.175), P(-0.09, 0.63, 0, 0.145, 0.14), P(-0.15, 0.75, 0, 0.115, 0.115)], { k: 0.06, steps: 9 });
  const H = frame([-0.22, 0.865, 0], -(12 + nib * 160)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  T('head', [[-0.04, 0.0, 0, 0.12, 0.118], [0.05, 0.015, 0, 0.127, 0.122], [0.14, -0.012, 0, 0.096, 0.092], [0.22, -0.036, 0, 0.058, 0.057]], { steps: 7 });
  T('chin', [[0.08, -0.08, 0, 0.055, 0.07], [0.19, -0.082, 0, 0.034, 0.042]], { k: 0.03 });
  T('nose', [[0.268, -0.022, 0, 0.015, 0.019]], { k: 0.01 });
  for (const s of [1, -1]) {
    T('chin', [[0.21, -0.058, s * 0.028, 0.034, 0.032]], { k: 0.02 });
    b.eye('eye', b.outside(H(0.105, 0.028, s * 0.05), [-0.35, 0.08, s * 0.93], -0.017), 0.036);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.055 * (1 - q) ** 0.6 * (1 + 0.5 * q) + 0.002; return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.45 * c : c); return H(-0.03 - 0.03 * q + deep * 0.6 - x * w * 0.78, 0.095 + 0.13 * q, s * (0.07 + 0.02 * q + deep * 0.78 + x * w * 0.6)); }); }));
    for (let i = 0; i < 6; i++) b.lock('hairs', [H(-0.055 + 0.006 * i, 0.2, s * 0.088), H(-0.07 + 0.008 * i, 0.25, s * 0.095), H(-0.1 + 0.014 * i, 0.3 - 0.004 * i * i, s * 0.105)], 0.0085, { n: 7, flat: 0.7, root: 1, tip: 0.1 }); // tufts on the ears
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.25, r = b.outside(H(0.225, -0.05 - 0.008 * i, s * 0.03), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] + 0.02, r[1] + a * 0.05, r[2] + s * 0.08], [r[0] + 0.07, r[1] - 0.01 + a * 0.13, r[2] + s * 0.16]], 0.002, { n: 7, flat: 1, tip: 0.35, root: 1 }); }
    // The haunch, and a long foot flat on the ground.
    b.tube('haunch', [P(0.17, 0.25, s * 0.15, 0.17, 0.085), P(0.03, 0.27, s * 0.185, 0.145, 0.075), P(-0.05, 0.2, s * 0.185, 0.085, 0.06)], { k: 0.05, steps: 6 });
    b.tube('foot', [P(0.12, 0.055, s * 0.185, 0.05, 0.045), P(-0.04, 0.04, s * 0.195, 0.036, 0.043), P(-0.17, 0.03, s * 0.205, 0.028, 0.046)], { k: 0.035, steps: 5 });
    for (let i = 0; i < 4; i++) b.tube('foot', [P(-0.17, 0.026, s * 0.205 + (i - 1.5) * 0.024, 0.0165, 0.0135), P(-0.235 + 0.008 * Math.abs(i - 1.5), 0.016, s * 0.21 + (i - 1.5) * 0.029, 0.011, 0.01)], { k: 0.008 });
    // Arms fold up to hold the acorn at its mouth.
    const paw = [-0.42, 0.645 + nib * 1.2, s * 0.052];
    b.tube('arm', [P(-0.11, 0.62, s * 0.115, 0.085, 0.055), P(-0.19, 0.51, s * 0.15, 0.056, 0.048)], { k: 0.045 });
    b.tube('arm', [P(-0.19, 0.51, s * 0.15, 0.05, 0.044), P(-0.32, 0.585, s * 0.115, 0.037, 0.034), [...paw, 0.032, 0.026]], { k: 0.025, steps: 5 });
    for (let i = 0; i < 3; i++) b.tube('foot', [[paw[0] - 0.01, paw[1] - 0.012 + i * 0.018, paw[2] + s * 0.004, 0.013, 0.013], [paw[0] - 0.05, paw[1] - 0.012 + i * 0.022, s * 0.047, 0.01, 0.01]], { k: 0.006 });
  }
  const A = [-0.478, 0.652 + nib * 1.2, 0], ring = (y, r) => Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU; return [A[0] + r * Math.cos(a) + (y - 0.0) * -0.25, A[1] + y, r * Math.sin(a)]; });
  b.loft('nut', [[-0.078, 0.003], [-0.07, 0.014], [-0.05, 0.035], [-0.02, 0.049], [0.015, 0.052]].map(([y, r]) => ring(y, r))); b.loft('cup', [[0.0, 0.05], [0.002, 0.061], [0.022, 0.062], [0.042, 0.05], [0.055, 0.028], [0.06, 0.008], [0.085, 0.007], [0.086, 0.001]].map(([y, r]) => ring(y, r)));
  // The tail stands up behind, then curls over at the top. It flicks.
  const f = (q) => 0.045 * q * Math.sin(TAU * t - 2.6 * q), z = (q) => 0.05 * q * Math.sin(TAU * t * 2 - 2 * q);
  b.tube('tail', [[0.3, 0.13, 0.06], [0.44, 0.15, 0.1], [0.565, 0.33, 0.15], [0.56, 0.58, 0.178], [0.5, 0.82, 0.185], [0.52, 1.04, 0.172], [0.64, 1.18, 0.135], [0.75, 1.16, 0.08], [0.79, 1.1, 0.02]].map(([x, y, r], i) => [x + f(i / 8), y, z(i / 8), r, r * 0.82]), { k: 0.03, steps: 9 });
  return b;
}

export const mats = { coat: { color: '#84492a', gloss: 0.16 }, white: { color: '#cbbfae', gloss: 0.14 }, nose: { color: '#2b1c19', gloss: 0.6 }, eye: { color: '#0d0907', gloss: 0.97 }, whisker: { color: '#2c2320', gloss: 0.2 }, nut: { color: '#8a5a22', gloss: 0.65 }, cup: { color: '#5b4630', gloss: 0.2 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye' || name === 'whisker' || name === 'nose') return name;
  if (name === 'nut') return ['nut', 1 + 0.08 * Math.sin(side * 14)];
  if (name === 'cup') return ['cup', 1 + 0.35 * Math.sin(Math.atan2(side, up) * 12 + p[1] * 260) * Math.sin(Math.atan2(side, up) * 12 - p[1] * 260)];
  if (name === 'hairs') return ['coat', 0.6];
  if (name === 'tail') { const a = Math.atan2(side, up), s = Math.sin(a * 13 + 5 * Math.sin(u * 9)) * 0.5 + Math.sin(a * 23 - u * 30) * 0.35 + Math.sin(a * 41 + u * 50) * 0.25; return ['coat', (1 + 0.2 * s) * (0.92 + 0.5 * ease(clamp((Math.abs(side) - 0.45) / 0.5)))]; }
  const h = 1 + 0.09 * hair(p[1] + 0.3 * p[0], p[0] * 1.1 + p[2]);
  if (name === 'chin') return ['white', h];
  if (name === 'ear') return up > 0.3 && u < 0.85 ? ['coat', 0.6] : ['coat', 0.9];
  if (name === 'foot') return ['coat', 1.15];
  if (name === 'body') { const edge = p[0] + 0.78 * (p[1] - 0.47) + 0.012 * Math.sin(p[1] * 70 + p[2] * 60); if (edge < -0.075 && Math.abs(p[2]) < 0.125) return ['white', h]; }
  if (name === 'head') { const e = body.eyes[0], d = Math.hypot(p[0] - e.at[0], p[1] - e.at[1]); return ['coat', h * (1 + 0.55 * ease(clamp((0.066 - d) / 0.02)))]; }
  return ['coat', h];
}
export const creature = { view: { from: [-4.8, 1.8, 6.8], to: [0.1, 0.6, 0], fov: 11.8, size: 1000 }, motion: { seconds: 1.6, frames: 24 }, still: 0.1, step: 0.055, fill: 0.24, build, mats, paint, base: 'coat', cell: 0.0076 };
export { views } from './views.mjs';
