/**
 * Legs for any animal that walks on four hooves, and the walk itself. Give joints and bone lengths in the animal's own
 * proportions, but at about a horse's size (1.2 to 1.6 tall) whatever it is: the thickness of joints is set for that.
 */
import { frame } from './flesh.mjs';

const D = 180 / Math.PI;
export const TAU = 2 * Math.PI, mix = (a, b, t) => a + (b - a) * t, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t));
export const ease = (t) => t * t * (3 - 2 * t);
/** A smooth loop through values at given moments of the cycle. */
export const loop = (keys) => (t) => {
  t = ((t % 1) + 1) % 1; const n = keys.length;
  let i = keys.findIndex((k, j) => t < (keys[j + 1]?.[0] ?? 2)); if (t < keys[0][0]) i = n - 1;
  const K = (j) => { const q = ((j % n) + n) % n; return [keys[q][0] + Math.floor(j / n), keys[q][1]]; };
  if (i === n - 1 && t < keys[0][0]) t += 1;
  const [a, b, c, d] = [K(i - 1), K(i), K(i + 1), K(i + 2)], h = c[0] - b[0], s = (t - b[0]) / h, m0 = ((c[1] - a[1]) / (c[0] - a[0])) * h, m1 = ((d[1] - b[1]) / (d[0] - b[0])) * h;
  return b[1] * (2 * s ** 3 - 3 * s * s + 1) + m0 * (s ** 3 - 2 * s * s + s) + c[1] * (3 * s * s - 2 * s ** 3) + m1 * (s ** 3 - s * s);
};
/** The knee between two bones of lengths a and b from p to q; `bend` picks the side it points to. */
export function joint(p, q, a, b, bend) {
  let dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy); const m = (a + b) * 0.9995;
  if (d > m) d = m;
  const l = Math.hypot(dx, dy), x = (a * a - b * b + d * d) / (2 * d), h = Math.sqrt(Math.max(0, a * a - x * x)) * bend;
  return [p[0] + (dx / l) * x - (dy / l) * h, p[1] + (dy / l) * x + (dx / l) * h];
}

/** Lays a tube with its height and width made thicker or thinner. */
const thick = (b, by) => (name, stations, o) => b.tube(name, stations.map(([x, y, z, r, w]) => [x, y, z, r * by, w * by]), o);

/** Where the foot is through one stride, from the moment it lands: x from its middle place, height, and tilt (toe down +). */
export function step(t, fore, { down: DOWN, stride: STRIDE, lift, hindLift, curl }) {
  t = ((t % 1) + 1) % 1;
  if (t < DOWN) { const s = t / DOWN, roll = clamp((s - 0.86) / 0.14); return { x: mix(-STRIDE / 2, STRIDE / 2, s), y: 0, tilt: 34 * ease(roll), load: Math.sin(Math.PI * clamp(s * 1.1)) }; }
  const s = (t - DOWN) / (1 - DOWN), go = ease(s) * 0.72 + s * 0.28;
  return { x: mix(STRIDE / 2, -STRIDE / 2, go), y: (fore ? 0.12 : 0.1) * (fore ? lift : hindLift ?? lift) * Math.sin(Math.PI * s ** 0.85) ** 1.1, tilt: loop([[0, 34], [0.22, (fore ? 56 : 44) * curl], [0.55, 26 * curl], [0.85, -10], [1, 0]].map(([a, b]) => [a * 0.98, b]))(s * 0.98), load: 0 };
}

function hoof(b, name, toe, tilt, z, { hoof: k, cloven, paw }) {
  if (paw) return pawed(b, name, toe, tilt, z, k);
  // Built round the toe, so a rolling hoof turns on its tip. f runs forward.
  const F = frame([toe[0], toe[1] + 0.002, z], -tilt), rings = (side) => [[0, 0, 0.066], [0.0, 0.004, 0.067], [0.05, -0.028, 0.055], [0.082, -0.05, 0.047], [0.09, -0.054, 0.04]].map(([u, f, r]) => Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU, c = Math.cos(a); return F(k * (f - 0.066 + r * c * (c < 0 ? 0.9 : 1)), k * u * (c < 0 ? 0.62 : 1), k * (r * 0.92 * Math.sin(a) * (cloven ? 0.52 : 1) + side)); }));
  const claw = (side) => b.loft(name, rings(side), { cap: true });
  if (cloven) { claw(0.034); claw(-0.034); } else claw(0);
  return F(-0.105 * k, 0.075 * k); // the middle of the crown, where the pastern goes in
}

/** A paw: a soft pad with four toes, turning on its toes as it leaves the ground. */
function pawed(b, name, toe, tilt, z, k) {
  const F = frame([toe[0], toe[1] + 0.004, z], -tilt), at = (f, u, s, r, w = r) => [...F(f * k, u * k, s * k), r * k, w * k];
  b.tube(name.replace('hoof', 'paw'), [at(-0.125, 0.05, 0, 0.04, 0.042), at(-0.06, 0.044, 0, 0.042, 0.055)], { k: 0.025 });
  for (const [f, s] of [[-0.034, -0.046], [-0.012, -0.017], [-0.012, 0.017], [-0.034, 0.046]]) {
    b.tube(name.replace('hoof', 'paw'), [at(f - 0.03, 0.036, s * 0.9, 0.027, 0.021), at(f, 0.025, s, 0.0235, 0.0185)], { k: 0.007 });
    b.tube(name.replace('hoof', 'claw'), [at(f + 0.018, 0.022, s, 0.008, 0.006), at(f + 0.038, 0.01, s, 0.003, 0.003)], { k: 0.004 });
  }
  return F(-0.118 * k, 0.075 * k);
}

function foreleg(b, n, t, side, dy, A) {
  const F = A.fore, z = side * F.z, s = step(t, true, A), swing = s.x, toe = [F.toe + swing, s.y], up = thick(b, F.flesh), low = thick(b, F.bone);
  const blade = [F.blade[0] + swing * 0.05 * A.follow, F.blade[1] + dy], point = [F.point[0] + swing * 0.13 * A.follow, F.point[1] + dy], elbow = [F.elbow[0] + swing * 0.17 * A.follow, F.elbow[1] + dy + Math.abs(swing) * 0.03];
  const crown = hoof(b, `${n} hoof`, toe, s.tilt, z, A), lean = (62 - s.load * 14 + s.tilt * 0.75) / D;
  const fet = [crown[0] + A.pastern * Math.cos(lean), crown[1] + A.pastern * Math.sin(lean)], knee = joint(elbow, fet, ...F.bones, -1);
  const zt = z * 0.98 + side * 0.012, zs = side * F.wide;
  up(`${n} shoulder`, [[blade[0], blade[1], zs * 0.72, 0.09, 0.05], [mix(blade[0], point[0], 0.5), mix(blade[1], point[1], 0.5), zs * 0.98, 0.125, 0.06], [point[0] + 0.05, point[1] + 0.02, zs * 0.93, 0.095, 0.065]], { k: 0.07 });
  up(`${n} arm`, [[point[0] + 0.02, point[1], zs * 0.9, 0.085, 0.065], [elbow[0] - 0.02, elbow[1] + 0.04, zs, 0.1, 0.07]], { k: 0.06 });
  up(`${n} triceps`, [[blade[0] + 0.02, mix(blade[1], elbow[1], 0.45), zs * 0.95, 0.09, 0.05], [elbow[0] + 0.045, elbow[1] + 0.05, zs, 0.075, 0.055]], { k: 0.06 });
  low(`${n} foreleg`, [[elbow[0] - 0.01, elbow[1] + 0.02, zt, 0.1, 0.075], [mix(elbow[0], knee[0], 0.3) - 0.008, mix(elbow[1], knee[1], 0.3), zt, 0.083, 0.064], [mix(elbow[0], knee[0], 0.72), mix(elbow[1], knee[1], 0.72), z, 0.05, 0.044], [knee[0], knee[1] + 0.05, z, 0.046, 0.045]], { k: 0.035 });
  low(`${n} knee`, [[knee[0] - 0.004, knee[1] + 0.035, z, 0.048, 0.047], [knee[0] - 0.004, knee[1] - 0.03, z, 0.044, 0.042]], { k: 0.03 });
  cannon(low, n, knee, fet, z, 0.031, 1);
  pastern(low, n, fet, crown, z);
}
function cannon(low, n, top, fet, z, r, back) {
  const dx = fet[0] - top[0], dy = fet[1] - top[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l; // toward the back
  low(`${n} cannon`, [[top[0], top[1], z, r * 1.15, r * 1.1], [mix(top[0], fet[0], 0.5), mix(top[1], fet[1], 0.5), z, r * 0.92, r * 0.88], [fet[0], fet[1] + 0.02, z, r * 1.1, r]], { k: 0.02 });
  const o = 0.03 * back; low(`${n} tendon`, [[top[0] + nx * o, top[1] + ny * o, z, 0.019, 0.016], [mix(top[0], fet[0], 0.5) + nx * o, mix(top[1], fet[1], 0.5) + ny * o, z, 0.016, 0.014], [fet[0] + nx * o, fet[1] + ny * o, z, 0.024, 0.02]], { k: 0.012 });
}
function pastern(low, n, fet, crown, z) {
  low(`${n} fetlock`, [[fet[0], fet[1], z, 0.043, 0.041]], { k: 0.025 });
  low(`${n} fetlock`, [[fet[0] + 0.022, fet[1] - 0.012, z, 0.03, 0.03]], { k: 0.025 });
  low(`${n} pastern`, [[fet[0], fet[1], z, 0.036, 0.034], [mix(fet[0], crown[0], 0.55), mix(fet[1], crown[1], 0.55), z, 0.034, 0.034], [crown[0], crown[1], z, 0.044, 0.044]], { k: 0.02 });
}

function hindleg(b, n, t, side, dy, K) {
  const G = K.hind, z = side * G.z, s = step(t, false, K), swing = s.x, toe = [G.toe + swing, s.y], hip = [G.hip[0] + swing * 0.03 * K.follow, G.hip[1] + dy], big = thick(b, G.flesh), low = thick(b, G.bone);
  const crown = hoof(b, `${n} hoof`, toe, s.tilt, z, K), lean = (60 - s.load * 10 + s.tilt * 0.7) / D, fet = [crown[0] + K.pastern * Math.cos(lean), crown[1] + K.pastern * Math.sin(lean)];
  // Stifle and hock are tied together in the real animal: they fold and open as one.
  const [A, B, C] = G.bones, chain = (q) => { const g = [0, -1], turn = (v, a) => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)], d1 = turn(g, -q * 0.9), k = [d1[0] * A, d1[1] * A], d2 = turn(d1, q * 1.9), h = [k[0] + d2[0] * B, k[1] + d2[1] * B], d3 = turn(d2, -q * 1.55), f = [h[0] + d3[0] * C, h[1] + d3[1] * C]; return { k, h, f }; };
  const want = Math.hypot(fet[0] - hip[0], fet[1] - hip[1]); let lo = 0.05, hi = 1.5;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2, f = chain(m).f; if (Math.hypot(...f) > want) lo = m; else hi = m; }
  const c = chain(lo), turn = Math.atan2(fet[1] - hip[1], fet[0] - hip[0]) - Math.atan2(c.f[1], c.f[0]), put = (v) => [hip[0] + v[0] * Math.cos(turn) - v[1] * Math.sin(turn), hip[1] + v[0] * Math.sin(turn) + v[1] * Math.cos(turn)], stifle = put(c.k), hock = put(c.h);
  const zt = side * G.wide, zk = z * 1.0 + side * 0.03;
  big(`${n} thigh`, [[hip[0] - 0.02, hip[1] + 0.02, zt * 0.8, 0.19, 0.1], [mix(hip[0], stifle[0], 0.55), mix(hip[1], stifle[1], 0.55), zt, 0.165, 0.09], [stifle[0] + 0.03, stifle[1] + 0.02, zt * 0.98, 0.105, 0.075]], { k: 0.08 });
  big(`${n} ham`, [[hip[0] + 0.21, hip[1] + 0.03, zt * 0.62, 0.11, 0.09], [mix(hip[0] + 0.2, hock[0], 0.35), mix(hip[1], hock[1], 0.35), zt * 0.86, 0.105, 0.07], [mix(stifle[0], hock[0], 0.42) + 0.035, mix(stifle[1], hock[1], 0.42) + 0.02, zk, 0.06, 0.05]], { k: 0.07 });
  low(`${n} gaskin`, [[stifle[0] + 0.02, stifle[1], zt, 0.1, 0.075], [mix(stifle[0], hock[0], 0.35), mix(stifle[1], hock[1], 0.35), zk, 0.082, 0.06], [mix(stifle[0], hock[0], 0.75), mix(stifle[1], hock[1], 0.75), z, 0.05, 0.04], [hock[0], hock[1], z, 0.048, 0.042]], { k: 0.04 });
  // The point of the hock and the cord that runs down to it.
  const dx = fet[0] - hock[0], dy2 = fet[1] - hock[1], l = Math.hypot(dx, dy2), u = [-dx / l, -dy2 / l], r = [-dy2 / l, dx / l], cap = [hock[0] + r[0] * 0.042 + u[0] * 0.05, hock[1] + r[1] * 0.042 + u[1] * 0.05];
  low(`${n} cord`, [[mix(stifle[0], hock[0], 0.5) + 0.05, mix(stifle[1], hock[1], 0.5) + 0.04, zk, 0.03, 0.022], [cap[0], cap[1], z, 0.024, 0.021]], { k: 0.025 });
  low(`${n} hock`, [[cap[0], cap[1], z, 0.028, 0.026], [hock[0] + r[0] * 0.02, hock[1] + r[1] * 0.02 - 0.01, z, 0.048, 0.042], [hock[0] + dx * 0.16, hock[1] + dy2 * 0.16, z, 0.042, 0.038]], { k: 0.025 });
  cannon(low, n, [hock[0] + dx * 0.12, hock[1] + dy2 * 0.12], fet, z, 0.034, 1);
  pastern(low, n, fet, crown, z);
}

/**
 * Four legs at moment `t`, which runs 0 to 1. `order` says when each foot lands; a walk is left hind, left fore, right hind,
 * right fore, each down for a little over half the stride. `dy` lifts the body: one number, or a function of x if it pitches.
 * `paw: true` gives paws; `cloven: true` splits the hoof.
 */
export function legs(b, t, dy, plan) {
  const A = { down: 0.62, stride: 0.92, lift: 1, curl: 1, hoof: 1, pastern: 0.115, follow: 1, order: { LH: 0, LF: 0.24, RH: 0.5, RF: 0.74 }, ...plan };
  A.fore = { flesh: 1, bone: 1, wide: 0.155, z: 0.115, ...plan.fore }; A.hind = { flesh: 1, bone: 1, wide: 0.165, z: 0.125, ...plan.hind };
  for (const [n, at] of Object.entries(A.order)) (n[1] === 'F' ? foreleg : hindleg)(b, n, t - at, n[0] === 'L' ? 1 : -1, typeof dy === 'function' ? dy(n[1] === 'F' ? A.fore.elbow[0] : A.hind.hip[0]) : dy, A);
}
