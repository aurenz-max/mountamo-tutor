/** A bay riding horse, 1.6 m at the withers, walking. It faces left and its left side faces the child. */
import { Body, frame } from '../../kit/flesh.mjs';
import { linear } from '../../kit/light.mjs';

const TAU = 2 * Math.PI, D = 180 / Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
const ease = (t) => t * t * (3 - 2 * t);
/** A smooth loop through values at given moments of the cycle. */
const loop = (keys) => (t) => {
  t = ((t % 1) + 1) % 1; const n = keys.length;
  let i = keys.findIndex((k, j) => t < (keys[j + 1]?.[0] ?? 2)); if (t < keys[0][0]) i = n - 1;
  const K = (j) => { const q = ((j % n) + n) % n; return [keys[q][0] + Math.floor(j / n), keys[q][1]]; };
  if (i === n - 1 && t < keys[0][0]) t += 1;
  const [a, b, c, d] = [K(i - 1), K(i), K(i + 1), K(i + 2)], h = c[0] - b[0], s = (t - b[0]) / h, m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return b[1] * (2 * s ** 3 - 3 * s * s + 1) + m0 * (s ** 3 - 2 * s * s + s) + c[1] * (3 * s * s - 2 * s ** 3) + m1 * (s ** 3 - s * s);
};
/** The knee between two bones of lengths a and b from p to q; `bend` picks the side it points to. */
function joint(p, q, a, b, bend) {
  let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); const m = (a + b) * 0.9995;
  if (d > m) d = m;
  const l = Math.hypot(dx, dy), x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)) * bend;
  return [p[0] + (dx / l) * x - (dy / l) * h, p[1] + (dy / l) * x + (dx / l) * h];
}

// ── The walk: each foot is down for 62% of the stride, in the order left hind, left fore, right hind, right fore. ──
const DOWN = 0.62, STRIDE = 0.92;
const LEGS = { LH: 0, LF: 0.24, RH: 0.5, RF: 0.74 };
/** Where the hoof is through one stride, from the moment it lands: x from its middle place, height, and tilt (toe down +). */
function step(t, fore) {
  t = ((t % 1) + 1) % 1;
  if (t < DOWN) { const s = t / DOWN, roll = clamp((s - 0.86) / 0.14); return { x: mix(-STRIDE / 2, STRIDE / 2, s), y: 0, tilt: 34 * ease(roll), load: Math.sin(Math.PI * clamp(s * 1.1)) }; }
  const s = (t - DOWN) / (1 - DOWN), go = ease(s) * 0.72 + s * 0.28;
  return { x: mix(STRIDE / 2, -STRIDE / 2, go), y: (fore ? 0.12 : 0.1) * Math.sin(Math.PI * s ** 0.85) ** 1.1, tilt: loop([[0, 34], [0.22, fore ? 56 : 44], [0.55, 26], [0.85, -10], [1, 0]].map(([a, b]) => [a * 0.98, b]))(s * 0.98), load: 0 };
}

function hoof(b, name, toe, tilt, z) {
  // Built round the toe, so a rolling hoof turns on its tip. f runs forward.
  const F = frame([toe[0], toe[1] + 0.002, z], -tilt), rings = [[0, 0, 0.066], [0.0, 0.004, 0.067], [0.05, -0.028, 0.055], [0.082, -0.05, 0.047], [0.09, -0.054, 0.04]].map(([u, f, r]) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU, c = Math.cos(a); return F(f - 0.066 + r * c * (c < 0 ? 0.9 : 1), u * (c < 0 ? 0.62 : 1), r * 0.92 * Math.sin(a)); }));
  b.loft(name, rings, { cap: true });
  return F(-0.105, 0.075); // the middle of the crown, where the pastern goes in
}

function foreleg(b, n, t, z, side, dy) {
  const s = step(t, true), swing = s.x, toe = [-0.6 + swing + 0.02, s.y];
  const blade = [-0.36 + swing * 0.05, 1.42 + dy], point = [-0.66 + swing * 0.13, 1.12 + dy], elbow = [-0.46 + swing * 0.17, 0.93 + dy + Math.abs(swing) * 0.03];
  const crown = hoof(b, `${n} hoof`, toe, s.tilt, z), up = (62 - s.load * 14 - s.tilt * 0.95) / D;
  const fet = [crown[0] + 0.115 * Math.cos(up), crown[1] + 0.115 * Math.sin(up)], knee = joint(elbow, fet, 0.45, 0.3, -1);
  const zt = z * 0.98 + side * 0.012, zs = side * 0.155;
  b.tube(`${n} shoulder`, [[blade[0], blade[1], zs * 0.72, 0.09, 0.05], [mix(blade[0], point[0], 0.5), mix(blade[1], point[1], 0.5), zs * 0.98, 0.125, 0.06], [point[0] + 0.05, point[1] + 0.02, zs * 0.93, 0.095, 0.065]], { k: 0.07 });
  b.tube(`${n} arm`, [[point[0] + 0.02, point[1], zs * 0.9, 0.085, 0.065], [elbow[0] - 0.02, elbow[1] + 0.04, zs, 0.1, 0.07]], { k: 0.06 });
  b.tube(`${n} triceps`, [[blade[0] + 0.02, mix(blade[1], elbow[1], 0.45), zs * 0.95, 0.09, 0.05], [elbow[0] + 0.045, elbow[1] + 0.05, zs, 0.075, 0.055]], { k: 0.06 });
  b.tube(`${n} foreleg`, [[elbow[0] - 0.01, elbow[1] + 0.02, zt, 0.1, 0.075], [mix(elbow[0], knee[0], 0.3) - 0.008, mix(elbow[1], knee[1], 0.3), zt, 0.083, 0.064], [mix(elbow[0], knee[0], 0.72), mix(elbow[1], knee[1], 0.72), z, 0.05, 0.044], [knee[0], knee[1] + 0.05, z, 0.046, 0.045]], { k: 0.035 });
  b.tube(`${n} knee`, [[knee[0] - 0.004, knee[1] + 0.035, z, 0.048, 0.047], [knee[0] - 0.004, knee[1] - 0.03, z, 0.044, 0.042]], { k: 0.03 });
  cannon(b, n, knee, fet, z, 0.031, 1);
  pastern(b, n, fet, crown, z);
}
function cannon(b, n, top, fet, z, r, back) {
  const dx = fet[0] - top[0], dy = fet[1] - top[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; // toward the back
  b.tube(`${n} cannon`, [[top[0], top[1], z, r * 1.15, r * 1.1], [mix(top[0], fet[0], 0.5), mix(top[1], fet[1], 0.5), z, r * 0.92, r * 0.88], [fet[0], fet[1] + 0.02, z, r * 1.1, r]], { k: 0.02 });
  const o = 0.03 * back; b.tube(`${n} tendon`, [[top[0] + nx * o, top[1] + ny * o, z, 0.019, 0.016], [mix(top[0], fet[0], 0.5) + nx * o, mix(top[1], fet[1], 0.5) + ny * o, z, 0.016, 0.014], [fet[0] + nx * o, fet[1] + ny * o, z, 0.024, 0.02]], { k: 0.012 });
}
function pastern(b, n, fet, crown, z) {
  b.tube(`${n} fetlock`, [[fet[0], fet[1], z, 0.043, 0.041]], { k: 0.025 });
  b.tube(`${n} fetlock`, [[fet[0] + 0.022, fet[1] - 0.012, z, 0.03, 0.03]], { k: 0.025 });
  b.tube(`${n} pastern`, [[fet[0], fet[1], z, 0.036, 0.034], [mix(fet[0], crown[0], 0.55), mix(fet[1], crown[1], 0.55), z, 0.034, 0.034], [crown[0], crown[1], z, 0.044, 0.044]], { k: 0.02 });
}

function hindleg(b, n, t, z, side, dy) {
  const s = step(t, false), swing = s.x, toe = [0.52 + swing + 0.02, s.y], hip = [0.56 + swing * 0.03, 1.27 + dy];
  const crown = hoof(b, `${n} hoof`, toe, s.tilt, z), up = (60 - s.load * 10 - s.tilt * 0.9) / D, fet = [crown[0] + 0.115 * Math.cos(up), crown[1] + 0.115 * Math.sin(up)];
  // Stifle and hock are tied together in a real horse: they fold and open as one.
  const A = 0.37, B = 0.43, C = 0.38, chain = (q) => { const g = [0, -1], turn = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], d1 = turn(g, -q * 0.9), k = [d1[0] * A, d1[1] * A], d2 = turn(d1, q * 1.9), h = [k[0] + d2[0] * B, k[1] + d2[1] * B], d3 = turn(d2, -q * 1.55), f = [h[0] + d3[0] * C, h[1] + d3[1] * C]; return { k, h, f }; };
  const want = Math.hypot(fet[0] - hip[0], fet[1] - hip[1]); let lo = 0.05, hi = 1.5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, f = chain(m).f; if (Math.hypot(...f) > want) lo = m; else hi = m; }
  const c = chain(lo), turn = Math.atan2(fet[1] - hip[1], fet[0] - hip[0]) - Math.atan2(c.f[1], c.f[0]), put = (v) => [hip[0] + v[0] * Math.cos(turn) - v[1] * Math.sin(turn), hip[1] + v[0] * Math.sin(turn) + v[1] * Math.cos(turn)], stifle = put(c.k), hock = put(c.h);
  const zt = side * 0.165, zk = z * 1.0 + side * 0.03;
  b.tube(`${n} thigh`, [[hip[0] - 0.02, hip[1] + 0.02, zt * 0.8, 0.19, 0.1], [mix(hip[0], stifle[0], 0.55), mix(hip[1], stifle[1], 0.55), zt, 0.165, 0.09], [stifle[0] + 0.03, stifle[1] + 0.02, zt * 0.98, 0.105, 0.075]], { k: 0.08 });
  b.tube(`${n} ham`, [[hip[0] + 0.21, hip[1] + 0.03, zt * 0.62, 0.11, 0.09], [mix(hip[0] + 0.2, hock[0], 0.35), mix(hip[1], hock[1], 0.35), zt * 0.86, 0.105, 0.07], [mix(stifle[0], hock[0], 0.42) + 0.035, mix(stifle[1], hock[1], 0.42) + 0.02, zk, 0.06, 0.05]], { k: 0.07 });
  b.tube(`${n} gaskin`, [[stifle[0] + 0.02, stifle[1], zt, 0.1, 0.075], [mix(stifle[0], hock[0], 0.35), mix(stifle[1], hock[1], 0.35), zk, 0.082, 0.06], [mix(stifle[0], hock[0], 0.75), mix(stifle[1], hock[1], 0.75), z, 0.05, 0.04], [hock[0], hock[1], z, 0.048, 0.042]], { k: 0.04 });
  // The point of the hock and the cord that runs down to it.
  const dx = fet[0] - hock[0], dy2 = fet[1] - hock[1], l = Math.hypot(dx, dy2), u = [-dx / l, -dy2 / l], r = [-dy2 / l, dx / l], cap = [hock[0] + r[0] * 0.042 + u[0] * 0.05, hock[1] + r[1] * 0.042 + u[1] * 0.05];
  b.tube(`${n} cord`, [[mix(stifle[0], hock[0], 0.5) + 0.05, mix(stifle[1], hock[1], 0.5) + 0.04, zk, 0.03, 0.022], [cap[0], cap[1], z, 0.024, 0.021]], { k: 0.025 });
  b.tube(`${n} hock`, [[cap[0], cap[1], z, 0.028, 0.026], [hock[0] + r[0] * 0.02, hock[1] + r[1] * 0.02 - 0.01, z, 0.048, 0.042], [hock[0] + dx * 0.16, hock[1] + dy2 * 0.16, z, 0.042, 0.038]], { k: 0.025 });
  cannon(b, n, [hock[0] + dx * 0.12, hock[1] + dy2 * 0.12], fet, z, 0.034, 1);
  pastern(b, n, fet, crown, z);
}

export function build(t = 0) {
  const b = new Body(), dy = 0.014 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)); // the head drops as each forefoot takes weight
  const roll = 0.012 * Math.sin(TAU * t);
  b.tube('trunk', [[-0.71, 1.17, 0, 0.11, 0.1], [-0.635, 1.17, 0, 0.21, 0.155], [-0.5, 1.175, 0, 0.31, 0.19], [-0.3, 1.17, 0, 0.345, 0.225], [-0.05, 1.172, 0, 0.345, 0.262], [0.2, 1.19, 0, 0.332, 0.275], [0.42, 1.225, 0, 0.295, 0.26], [0.6, 1.262, 0, 0.283, 0.24], [0.76, 1.27, 0, 0.24, 0.2], [0.87, 1.27, 0, 0.14, 0.12]].map(p => [p[0], p[1] + dy, p[2] + roll * (p[0] - 0.1), p[3], p[4]]), { k: 0.05, steps: 12 });
  b.tube('withers', [[-0.66, 1.42, 0, 0.1, 0.07], [-0.42, 1.49, 0, 0.1, 0.06], [-0.18, 1.46, 0, 0.08, 0.07], [0.05, 1.42, 0, 0.07, 0.08]].map(p => [p[0], p[1] + dy, ...p.slice(2)]), { k: 0.08 });
  for (const s of [1, -1]) {
    b.tube('croup', [[0.34, 1.34 + dy, s * 0.13, 0.1, 0.1], [0.56, 1.395 + dy, s * 0.115, 0.125, 0.11], [0.76, 1.36 + dy, s * 0.09, 0.1, 0.09]], { k: 0.14 });
    b.tube('breast', [[-0.7, 1.13 + dy, s * 0.085, 0.085, 0.07], [-0.61, 1.01 + dy, s * 0.08, 0.085, 0.07]], { k: 0.05 });
  }
  // Neck and head.
  const drop = -0.045 * nod, poll = [-1.13 - 0.01 * nod, 1.93 + drop + dy], mid = [-0.93, 1.69 + drop * 0.5 + dy];
  b.tube('neck', [[-0.5, 1.25 + dy, 0, 0.3, 0.14], [-0.7, 1.46 + dy * 1.0, 0, 0.215, 0.105], [mid[0], mid[1], 0, 0.155, 0.08], [poll[0] + 0.045, poll[1] - 0.075, 0, 0.115, 0.068], [poll[0] - 0.005, poll[1] - 0.02, 0, 0.085, 0.06]], { k: 0.06, steps: 12 });
  b.tube('crest', [[-0.5, 1.5 + dy, 0, 0.06, 0.04], [-0.72, 1.65 + dy + drop * 0.2, 0, 0.05, 0.034], [mid[0] + 0.09, mid[1] + 0.12, 0, 0.045, 0.03], [poll[0] + 0.06, poll[1] - 0.005, 0, 0.04, 0.03]], { k: 0.06 });
  const H = frame(poll, -(50 + 3 * nod)), T = (name, st, o) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...o });
  T('head', [[-0.01, -0.03, 0, 0.075, 0.07], [0.09, -0.05, 0, 0.115, 0.088], [0.17, -0.065, 0, 0.118, 0.082], [0.27, -0.055, 0, 0.092, 0.06], [0.38, -0.045, 0, 0.071, 0.05], [0.48, -0.045, 0, 0.066, 0.05], [0.545, -0.05, 0, 0.055, 0.046], [0.575, -0.055, 0, 0.036, 0.036]], { steps: 7 });
  for (const s of [1, -1]) {
    T('jaw', [[0.1, -0.105, s * 0.045, 0.082, 0.032], [0.15, -0.1, s * 0.045, 0.075, 0.03]], { k: 0.03 }); // the round of the jaw
    T('brow', [[0.105, 0.03, s * 0.058, 0.022, 0.02], [0.155, 0.026, s * 0.06, 0.02, 0.018]], { k: 0.025 }); // brow
    T('cheek', [[0.19, -0.035, s * 0.066, 0.014, 0.014], [0.3, -0.03, s * 0.052, 0.01, 0.012]], { k: 0.03 }); // cheekbone
    T('lid', [[0.105, -0.004, s * 0.071, 0.008, 0.009], [0.135, 0.018, s * 0.074, 0.009, 0.011], [0.165, 0.002, s * 0.069, 0.008, 0.008]], { k: 0.012 });
    b.eye('eye', H(0.136, -0.004, s * 0.0665), 0.0245);
    T('nose', [[0.5, -0.022, s * 0.033, 0.032, 0.022]], { k: 0.02 });
    T('nostril', [[0.505, -0.012, s * 0.058, 0.013, 0.02], [0.532, -0.026, s * 0.056, 0.016, 0.02]], { k: 0.008, cut: true });
    const flick = s * 6 * Math.sin(TAU * t);
    b.loft('ear', Array.from({ length: 9 }, (_, i) => { const q = i / 8, w = 0.04 * Math.sin(Math.PI * (0.2 + 0.78 * q)) ** 0.9 + 0.002, F = -0.005 - 0.05 * q + 0.03 * q * q, u = 0.02 + 0.15 * q; return Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TAU, c = Math.cos(a), f = w * 0.62 * (c > 0 ? c * -0.35 : c); return H(F + f * 0.86, u + f * 0.5, s * (0.046 + 0.02 * Math.sin(q * 2.2)) + w * Math.sin(a) + flick * 0.0006 * q); }); }));
  }
  T('muzzle', [[0.535, -0.1, 0, 0.026, 0.03], [0.5, -0.105, 0, 0.022, 0.028]], { k: 0.02 }); // lower lip and chin
  T('mouth', [[0.44, -0.083, 0.05, 0.004, 0.012], [0.57, -0.086, 0.03, 0.004, 0.02]], { k: 0.006, cut: true });
  // Legs.
  for (const [n, at] of Object.entries(LEGS)) { const s = n[0] === 'L' ? 1 : -1; (n[1] === 'F' ? foreleg : hindleg)(b, n, t - at, s * (n[1] === 'F' ? 0.115 : 0.125), s, dy); }
  hair(b, t, poll, mid, dy, drop, H);
  return b;
}

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function hair(b, t, poll, mid, dy, drop, H) {
  const r = seeded(11), N = 46;
  const top = (q) => { const P = [[poll[0] + 0.03, poll[1] + 0.05], [mid[0] + 0.12, mid[1] + 0.165], [-0.7, 1.725 + dy + drop * 0.2], [-0.47, 1.6 + dy]], x = q * 3, i = Math.min(2, Math.floor(x)), s = x - i, g = (k) => P[clamp(k, 0, 3)]; return [0, 1].map(j => { const [a, c, d, e] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return 0.5 * (2 * c + (d - a) * s + (2 * a - 5 * c + 4 * d - e) * s * s + (3 * c - a - 3 * d + e) * s ** 3); }); };
  for (let i = 0; i < N; i++) {
    const q = i / (N - 1), [x, y] = top(q), len = (0.17 + 0.12 * Math.sin(Math.PI * clamp(q * 1.05))) * (0.85 + 0.35 * r()), back = 0.03 + 0.05 * r(), sway = 0.018 * Math.sin(TAU * (2 * t - q * 0.7) + r() * 0.8), w = 0.6 + 0.4 * Math.sin(Math.PI * clamp(0.12 + q));
    b.lock('mane', [[x, y - 0.03, -0.035], [x + 0.006, y + 0.006, 0.008], [x + back * 0.35 + sway * 0.3, y - len * 0.35, 0.08 + 0.03 * q + 0.01 * r()], [x + back * 0.8 + sway * 0.7, y - len * 0.72, 0.105 + 0.05 * q + 0.012 * r()], [x + back + sway * 1.3, y - len, 0.108 + 0.055 * q + 0.015 * r()]], 0.017 * w + 0.006 * r(), { flat: 0.45, n: 8, root: 0.8 });
  }
  for (let i = 0; i < 13; i++) { const z = (i - 6) * 0.006, sway = 0.006 * Math.sin(TAU * 2 * t + i), l = 0.13 + 0.09 * r(), wild = (r() - 0.5) * 0.02; b.lock('mane', [H(-0.035, 0.05, z * 0.5), H(0.0, 0.07, z), H(l * 0.5, 0.074, z * 1.5 + wild * 0.4), H(l, 0.062, z * 2 + sway + wild)], 0.0095, { n: 7, face: [-0.6, 0.7, 0.2] }); }
  // The tail hangs from the dock, lifts a little as the horse moves, and lags behind it.
  const M = 44;
  for (let i = 0; i < M; i++) {
    const a = r() * TAU, k = Math.sqrt(r()), dx = Math.cos(a) * k, dz = Math.sin(a) * k, long = 0.86 + 0.16 * r(), s1 = 0.05 * Math.sin(TAU * t - 0.6), s2 = 0.11 * Math.sin(TAU * t - 1.7), lag = 0.02 * Math.sin(2 * TAU * t - 1);
    b.lock('tail', [[0.84 + dx * 0.012, 1.44 + dy, dz * 0.02], [0.93 + dx * 0.025 + lag, 1.43 + dy + dx * 0.012, dz * 0.03 + s1 * 0.2], [1.0 + dx * 0.05 + lag, 1.15, dz * 0.06 + s1], [1.005 + dx * 0.065, 1.42 - long * 0.62, dz * 0.075 + s1 + s2 * 0.5], [0.99 + dx * 0.05 - lag, 1.42 - long, dz * 0.045 + s2]], 0.017 + 0.007 * r(), { flat: 0.5, n: 11, face: [0.2, 0, 1], tip: 0.05 });
  }
}

const coat = linear('#5f2f17');
export const mats = {
  coat: { rgb: coat, color: '#5f2f17', gloss: 0.26 }, dark: { color: '#1f1819', gloss: 0.4 }, hair: { color: '#1b171a', gloss: 0.45, step: 2.2 },
  white: { color: '#e4ddd2', gloss: 0.3 }, hoof: { color: '#4a4038', gloss: 0.45 }, eye: { color: '#120b08', gloss: 0.93 },
};
/** Bay: red-brown, darker along the back, paler under the belly, with black legs, mane and tail. */
export function paint(name, u, up, side, p, body) {
  if (name === 'mane' || name === 'tail') return 'hair';
  if (name === 'eye') return 'eye';
  if (name === 'ear') return ['coat', 1 - 0.6 * clamp((u - 0.6) / 0.4)];
  if (name.endsWith('hoof')) return ['hoof', 0.85 + 0.2 * u];
  if (/cannon|tendon|fetlock|pastern/.test(name)) return name.startsWith('LH') && /fetlock|pastern/.test(name) ? 'white' : 'dark';
  if (/knee|hock|cord/.test(name)) return ['dark', 1.1];
  let g = 1;
  if (/foreleg/.test(name)) g = 1 - 0.8 * ease(clamp((u - 0.35) / 0.5));
  if (/gaskin/.test(name)) g = 1 - 0.8 * ease(clamp((u - 0.4) / 0.45));
  if (name === 'muzzle' || name === 'nose' || name === 'mouth') g = 0.3;
  if (name === 'nostril') g = 0.08;
  if (name === 'head') g = 1 - 0.78 * ease(clamp((u - 0.52) / 0.3));
  if (/head|brow|lid|cheek/.test(name)) for (const e of body.eyes) g *= 1 - 0.75 * clamp(1.5 - Math.hypot(p[0] - e.at[0], p[1] - e.at[1], (p[2] - e.at[2]) * 0.5) / e.r * 0.85);
  return ['coat', g];
}

export const creature = { view: { from: [-4.6, 2.35, 9.2], to: [-0.13, 1.03, 0], fov: 17.5, size: 1000 }, motion: { seconds: 1.15, frames: 24 }, still: 0.36, step: 0.036, build, mats, paint, base: 'coat', cell: 0.01 };
