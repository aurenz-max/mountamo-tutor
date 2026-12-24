/** A brown monkey sitting and eating a banana, facing left. One unit is about 45 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { add, cross, sub, unit } from '../../kit/solids.mjs';
import { along } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, loop, mix } from '../../kit/legs.mjs';

const bite = loop([[0, 0], [0.12, 0], [0.32, 1], [0.44, 1], [0.64, 0], [0.85, 0]]), chew = (t) => (t > 0.48 && t < 0.98 ? 0.5 - 0.5 * Math.cos(TAU * (t - 0.48) * 8) : 0);
export function build(t = 0) {
  const b = new Body(), P = (x, y, z, r, w) => [x, y, z, r, w], m = clamp(bite(t)), jaw = 0.012 * chew(t) + 0.02 * Math.max(0, 1 - Math.abs(t - 0.36) / 0.08);
  b.tube('body', [P(0.16, 0.16, 0, 0.17, 0.18), P(0.12, 0.32, 0, 0.2, 0.19), P(0.05, 0.52, 0, 0.185, 0.18), P(-0.02, 0.7, 0, 0.16, 0.175), P(-0.06, 0.82, 0, 0.115, 0.12)], { k: 0.06, steps: 9 });
  const H = frame([-0.12, 0.98 - 0.01 * m, 0], -(4 + 5 * m)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q });
  T('head', [[-0.05, 0.03, 0, 0.15, 0.142], [0.04, 0.035, 0, 0.145, 0.14]], {});
  T('face', [[0.115, 0.03, 0, 0.075, 0.095], [0.12, -0.02, 0, 0.075, 0.09]], { k: 0.05 });
  T('face', [[0.13, -0.055, 0, 0.068, 0.078], [0.2, -0.065, 0, 0.052, 0.062]], { k: 0.035 }); // the round muzzle
  T('face', [[0.12, -0.115 - jaw, 0, 0.034, 0.062], [0.19, -0.118 - jaw, 0, 0.024, 0.045]], { k: 0.016 });
  for (const s of [1, -1]) {
    T('head', [[0.145, 0.088, s * 0.045, 0.021, 0.04]], { k: 0.025 }); // brow
    T('face', [[0.1, -0.025, s * 0.08, 0.045, 0.03]], { k: 0.03 });
    b.eye('eye', b.outside(H(0.17, 0.042, s * 0.045), [-0.9, 0.0, s * 0.44], -0.006), 0.025);
    T('nostril', [[0.13, -0.1 - jaw * 0.5, s * 0.078, 0.0035, 0.014], [0.2, -0.097 - jaw * 0.5, s * 0.058, 0.0035, 0.014], [0.255, -0.092 - jaw * 0.5, s * 0.012, 0.0035, 0.014]], { k: 0.005, cut: true });
    T('nostril', [[0.25, -0.032, s * 0.014, 0.012, 0.0075]], { k: 0.004, cut: true });
    b.loft('ear', Array.from({ length: 11 }, (_, i) => { const q = i / 10, w = 0.066 * Math.sqrt(1 - clamp((q - 0.4) / 0.61) ** 2) * (0.75 + 0.25 * clamp(q * 3)) + 0.002; return Array.from({ length: 20 }, (_, j) => { const a = (j / 20) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.4 * (c > 0 ? -0.35 * c : c); return H(-0.005 - 0.03 * q + deep * 0.9, 0.02 + x * w, s * (0.125 + 0.095 * q + deep * 0.3)); }); }));
    // Legs are drawn up in front, with the feet flat on the ground.
    b.tube('leg', [P(0.12, 0.2, s * 0.13, 0.12, 0.095), P(-0.08, 0.33, s * 0.2, 0.095, 0.08), P(-0.2, 0.4, s * 0.215, 0.066, 0.06)], { k: 0.05, steps: 6 });
    b.tube('leg', [P(-0.2, 0.4, s * 0.215, 0.064, 0.058), P(-0.17, 0.22, s * 0.205, 0.056, 0.05), P(-0.14, 0.07, s * 0.2, 0.038, 0.038)], { k: 0.035, steps: 6 });
    b.tube('hand', [P(-0.11, 0.045, s * 0.2, 0.038, 0.04), P(-0.22, 0.034, s * 0.215, 0.028, 0.048)], { k: 0.025 });
    for (let i = 0; i < 4; i++) { const z = s * 0.215 + (i - 1.5) * 0.026; b.tube('hand', [P(-0.22, 0.03, z, 0.02, 0.0155), P(-0.3 + 0.01 * Math.abs(i - 1.3), 0.02, z * 1.0 + (i - 1.5) * 0.006, 0.0165, 0.0135)], { k: 0.008 }); }
    b.tube('hand', [P(-0.13, 0.034, s * 0.165, 0.021, 0.018), P(-0.2, 0.02, s * 0.125, 0.0155, 0.014)], { k: 0.012 }); // the big toe works like a thumb
  }
  const arm = (s, el, hand) => { const sh = [-0.03, 0.74, s * 0.155]; b.tube('arm', [[...sh, 0.09, 0.07], [...sh.map((v, i) => mix(v, el[i], 0.6)), 0.06, 0.055], [...el, 0.05, 0.047]], { k: 0.05, steps: 5 }); b.tube('arm', [[...el, 0.05, 0.047], [...el.map((v, i) => mix(v, hand[i], 0.5)), 0.047, 0.042], [...hand, 0.03, 0.028]], { k: 0.03, steps: 5 }); };
  // The far hand rests on its knee. The near hand lifts the banana.
  const rest = [-0.23, 0.475, -0.215]; arm(-1, [0.02, 0.5, -0.29], rest);
  for (let i = 0; i < 4; i++) b.tube('hand', [[rest[0], rest[1] - 0.005, rest[2] + (i - 1.5) * 0.02, 0.022, 0.015], [rest[0] - 0.07, rest[1] - 0.04, rest[2] + (i - 1.5) * 0.024, 0.014, 0.0125]], { k: 0.01 });
  const h = [mix(-0.4, -0.415, m), mix(0.62, 0.775, m), mix(0.13, 0.04, m)], el = [mix(-0.12, -0.15, m), mix(0.47, 0.55, m), mix(0.27, 0.24, m)]; arm(1, el, h);
  // The banana: peeled at the top, with three strips of skin hanging down.
  const B = frame([h[0] - 0.02, h[1] + 0.005, h[2]], 97 - 16 * m), line = along([[-0.12, 0.028], [-0.04, 0.0], [0.05, -0.008], [0.14, 0.012], [0.19, 0.035]].map(([f, u]) => [...B(f, u, 0)]), 26), ring = (i, r) => { const d = unit(sub(line[Math.min(25, i + 1)], line[Math.max(0, i - 1)])), X = unit(cross(d, [0, 0, 1])), Z = cross(X, d); return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU; return add(add(line[i], X, r * Math.cos(a)), Z, r * Math.sin(a)); }); };
  b.loft('peel', Array.from({ length: 15 }, (_, i) => ring(i, i < 3 ? 0.009 + 0.006 * i : 0.0315 - 0.0008 * (14 - i)))); b.loft('fruit', Array.from({ length: 14 }, (_, k) => ring(12 + k, 0.027 * Math.sqrt(1 - clamp((k - 7) / 6.1) ** 2) + 0.001)), { cap: true });
  for (const a of [0.3, 2.3, 4.3]) { const X = Math.cos(a), Z = Math.sin(a), at = line[14], q = (o, y) => [at[0] - X * o, at[1] + y, at[2] + Z * o]; b.lock('peel', [q(0.028, -0.01), q(0.055, 0.018), q(0.083, -0.015), q(0.085, -0.075), q(0.078, -0.115)], 0.026, { flat: 0.22, n: 14, face: [-X, 0, Z], root: 1, tip: 0.25 }); }
  for (let i = 0; i < 4; i++) { const u = -0.035 + i * 0.021, c = B(u - 0.005, 0.0, 0); b.tube('hand', [[c[0] + 0.036, c[1], h[2] + 0.004, 0.0165, 0.0165], [c[0] + 0.012, c[1], h[2] + 0.042, 0.0145, 0.0145], [c[0] - 0.028, c[1] - 0.002, h[2] + 0.03, 0.0125, 0.0125]], { k: 0.007, steps: 5 }); }
  // A long tail that curls at the end.
  const w = (q) => 0.05 * q * Math.sin(TAU * t - 2 * q);
  b.tube('tail', [[0.3, 0.1, 0, 0.05], [0.48, 0.055, 0.02, 0.041], [0.68, 0.1, 0.05, 0.037], [0.8, 0.27, 0.06, 0.034], [0.8, 0.47, 0.06, 0.031], [0.7, 0.6, 0.06, 0.029], [0.58, 0.59, 0.06, 0.026], [0.54, 0.49, 0.06, 0.023], [0.61, 0.43, 0.06, 0.017]].map(([x, y, z, r], i) => [x + w(i / 8), y + w(i / 8) * 0.3, z + w(i / 8) * 0.6, r, r]), { k: 0.03, steps: 8 });
  return b;
}

export const mats = { coat: { color: '#5e4029', gloss: 0.16 }, face: { color: '#a87c5e', gloss: 0.3 }, dark: { color: '#1d1412', gloss: 0.4 }, white: { color: '#a5672a', gloss: 0.95 }, eye: { color: '#0d0807', gloss: 0.97 }, peel: { color: '#c79a14', gloss: 0.4 }, fruit: { color: '#cfc08e', gloss: 0.25 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)), d = Math.hypot(p[1] - e.at[1], p[2] - e.at[2] - Math.sign(e.at[2]) * 0.003) / e.r; return d < 0.45 || d > 0.88 ? 'eye' : 'white'; }
  if (name === 'nostril') return ['dark', 0.7];
  if (name === 'fruit') return 'fruit';
  if (name === 'peel') return ['peel', u < 0.12 ? 0.55 : 1 + 0.05 * Math.sin(p[1] * 170)];
  if (name === 'hand') return ['face', 0.72];
  if (name === 'ear') return up > 0.2 && u > 0.05 ? ['face', 0.8] : ['face', 0.68];
  const h = 1 + 0.13 * hair(p[1] + 0.3 * p[0], p[0] - 0.2 * p[1] + p[2]);
  if (name === 'face') { const y = p[1] - body.eyes[0].at[1]; return y > 0.05 ? ['coat', h] : ['face', 1 - 0.12 * ease(clamp((-y - 0.09) / 0.05))]; }
  return ['coat', h * (name === 'body' && up < -0.3 ? 1 + 0.6 * ease(clamp((-up - 0.3) / 0.4)) : 1)];
}
export const creature = { view: { from: [-6.0, 1.7, 5.8], to: [0.12, 0.55, 0], fov: 10.6, size: 1000 }, motion: { seconds: 3.4, frames: 26 }, still: 0.02, step: 0.055, fill: 0.26, build, mats, paint, base: 'coat', cell: 0.0074 };
export { views } from './views.mjs';
