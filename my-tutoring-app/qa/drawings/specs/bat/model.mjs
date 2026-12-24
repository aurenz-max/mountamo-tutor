/** A small brown bat flying to the left, drawn at about seven times life size. The wing is skin stretched over an arm and four long fingers. */
import { Body, hair } from '../../kit/flesh.mjs';
import { add, unit } from '../../kit/solids.mjs';
import { TAU, clamp, mix } from '../../kit/legs.mjs';

const R = Math.PI / 180, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
/** A point on a bent line through three points. */
const bent = (a, m, b, t) => (t < 0.5 ? lerp(a, m, t * 2) : lerp(m, b, t * 2 - 1));

function wing(b, t, side, dy) {
  const beat = Math.cos(TAU * t), push = Math.sin(TAU * t), fold = Math.max(0, -push) ** 1.2; // push > 0 on the way down
  const e1 = 14 + 36 * beat, e2 = e1 - 6 + 8 * push - 8 * fold, e3 = e1 - 10 + 22 * push - 16 * fold, dir = (a, e) => [Math.sin(a * R), Math.cos(a * R) * Math.sin(e * R), Math.cos(a * R) * Math.cos(e * R) * side];
  const S = [-0.1, 0.05 + dy, side * 0.075], E = add(S, dir(32 + 14 * fold, e1), 0.24), W = add(E, dir(-30 - 10 * fold, e2), 0.38), P = (a, l) => add(W, dir(a + 22 * fold, e3), l);
  const tip2 = P(-4, 0.36), tip3 = P(6, 0.6), tip4 = P(38, 0.5), tip5 = P(72, 0.42), K = [0.25, -0.02 + dy, side * 0.1], puff = 0.07 * push + 0.03, up = unit([0.05, 1, -0.25 * side * beat]);
  // Skin between two lines, pulled in at its free edge and filled by the air.
  const skin = (a, c, pull, n = 14, m = 14) => b.sheet('skin', Array.from({ length: n }, (_, i) => Array.from({ length: m }, (_, j) => { const u = i / (n - 1), v = j / (m - 1), k = u * (1 - pull * Math.sin(Math.PI * v)), A = a(v), C = c(v); return add(lerp(A, C, k), up, puff * Math.sin(Math.PI * v) * Math.sin(Math.PI * 0.62 * k + 0.2 * k)); })));
  const point = () => W;
  skin(point, (v) => lerp(tip3, tip4, v), 0.17); skin(point, (v) => lerp(tip4, tip5, v), 0.17); skin(point, (v) => lerp(tip2, tip3, v), 0.03, 10, 6);
  skin((v) => bent(W, E, S, v), (v) => bent(tip5, lerp(tip5, K, 0.5), K, v), 0.16, 16, 24);
  b.sheet('skin', Array.from({ length: 5 }, (_, i) => Array.from({ length: 12 }, (_, j) => { const v = j / 11, front = lerp(add(S, [-1, 0, 0], 0.02), W, v); return lerp(bent(S, E, W, v), front, (i / 4) * 0.96); }))); // the small flap in front of the elbow
  const bone = (l, r, tip = 0.4) => b.lock('bone', l, r, { flat: 1, root: 1, tip, n: 10 }), bow = (p, k = 0.02) => [W, add(lerp(W, p, 0.5), up, puff * 0.35 + k), p];
  b.tube('arm', [[...S, 0.036, 0.034], [...lerp(S, E, 0.5), 0.027, 0.026], [...E, 0.018, 0.018]], { k: 0.04 });
  bone([E, add(lerp(E, W, 0.5), up, 0.01), W], 0.0155, 0.7);
  bone(bow(tip2, 0.004), 0.007); bone(bow(tip3), 0.0085); bone(bow(tip4), 0.008); bone(bow(tip5), 0.008);
  bone([W, add(W, unit([-1, 0.25, 0.3 * side]), 0.045), add(W, unit([-1, -0.35, 0.2 * side]), 0.07)], 0.008, 0.2); // the thumb is a small hook
}

export function build(t = 0) {
  const b = new Body(), dy = -0.04 * Math.cos(TAU * (t + 0.02)), P = (x, y, z, r, w) => [x, y + dy, z, r, w];
  b.floating = true;
  b.tube('body', [P(-0.2, 0.03, 0, 0.085, 0.085), P(-0.11, 0.02, 0, 0.115, 0.115), P(0.0, 0.005, 0, 0.12, 0.115), P(0.12, -0.005, 0, 0.1, 0.095), P(0.22, -0.01, 0, 0.066, 0.066), P(0.28, -0.01, 0, 0.03, 0.035)], { k: 0.04, steps: 10 });
  b.tube('head', [P(-0.24, 0.05, 0, 0.09, 0.088), P(-0.315, 0.065, 0, 0.088, 0.088), P(-0.37, 0.05, 0, 0.066, 0.066)], { k: 0.035, steps: 7 });
  b.tube('snout', [P(-0.385, 0.038, 0, 0.044, 0.05), P(-0.43, 0.03, 0, 0.034, 0.041)], { k: 0.025 });
  b.tube('jaw', [P(-0.36, 0.0, 0, 0.026, 0.042), P(-0.42, -0.002, 0, 0.016, 0.028)], { k: 0.012 });
  b.tube('nose', [P(-0.456, 0.042, 0, 0.014, 0.024)], { k: 0.008 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside([-0.385, 0.085 + dy, s * 0.025], unit([-0.55, 0.2, s * 0.8]), -0.006), 0.0165);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.055 * Math.sin(Math.PI * (0.24 + 0.75 * q)) ** 0.75 + 0.002; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.55 * c : c); return [-0.3 - (deep * 0.75 - x * w * 0.66) + 0.02 * q, 0.125 + 0.17 * q + dy, s * (0.055 + 0.045 * q + deep * 0.66 + x * w * 0.75)]; }); }));
    b.tube('leg', [P(0.2, -0.03, s * 0.05, 0.026, 0.026), P(0.25, -0.02, s * 0.1, 0.012, 0.012), P(0.3, -0.03, s * 0.105, 0.011, 0.012)], { k: 0.015 });
    for (const a of [-1, 0, 1]) b.lock('bone', [P(0.3, -0.03, s * 0.105, 0, 0).slice(0, 3), P(0.33, -0.032, s * 0.105 + a * 0.01, 0, 0).slice(0, 3), P(0.345, -0.05, s * 0.105 + a * 0.014, 0, 0).slice(0, 3)], 0.005, { flat: 1, n: 5 });
    wing(b, t, s, dy);
  }
  const tail = [0.42, 0.01 + dy, 0]; // skin runs from leg to leg round the tail
  for (const s of [1, -1]) b.sheet('skin', Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => { const u = i / 7, v = j / 7, A = lerp([0.24, -0.01 + dy, s * 0.09], [0.24, 0.0 + dy, 0], v), C = lerp([0.32, -0.03 + dy, s * 0.105], tail, v); return lerp(A, C, u * (1 - 0.12 * Math.sin(Math.PI * v))); })));
  b.lock('bone', [[0.26, dy, 0], [0.34, 0.012 + dy, 0], tail], 0.009, { flat: 1, n: 6 });
  return b;
}

export const mats = { fur: { color: '#6b4a30', gloss: 0.18 }, skin: { color: '#3a2823', rgb: [0.05, 0.024, 0.017], gloss: 0.32, thin: 0.9 }, bone: { color: '#5b4036', gloss: 0.35 }, face: { color: '#33241f', gloss: 0.4 }, eye: { color: '#070506', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'skin' || name === 'bone') return name === 'skin' ? ['skin', 1 + 0.07 * Math.sin(up * 34) * Math.sin(u * 9)] : name;
  if (/snout|jaw|nose|leg/.test(name)) return name === 'nose' ? ['face', 0.6] : 'face';
  if (name === 'ear') return ['face', up > 0.2 ? 1.5 : 1];
  if (name === 'arm') return p[2] * p[2] > 0.028 ? 'bone' : 'fur';
  return ['fur', (1 + 0.13 * hair(p[0] * 2, p[1] * 2 + p[2])) * (p[1] < -0.02 ? 1.3 : 1)];
}
export const creature = { view: { from: [-4.6, 1.5, 4.3], to: [-0.02, 0.1, 0], fov: 20, size: 1000 }, motion: { seconds: 0.95, frames: 22 }, still: 0.1, floating: true, fill: 0.42, build, mats, paint, base: 'fur', cell: 0.0055 };
export { views } from './views.mjs';
