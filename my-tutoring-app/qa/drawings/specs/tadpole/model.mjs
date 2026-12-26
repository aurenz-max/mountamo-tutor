/** A frog's tadpole, swimming to the left: a round body and a long tail with a thin clear fin above and below. Lengths are in tadpole lengths (about 4 cm). */
import { Body, along } from '../../kit/flesh.mjs';

const TAU = 2 * Math.PI, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix = (a, b, t) => a + (b - a) * t;
const X = (s) => -0.5 + s, sway = (s, t) => (0.006 + 0.13 * Math.max(0, s - 0.3) ** 1.3) * Math.sin(TAU * (t - 0.9 * s));
//        s, half height, half width, middle
const FORM = [[0.0, 0.03, 0.045, -0.012], [0.03, 0.085, 0.095, -0.008], [0.09, 0.137, 0.142, -0.002], [0.17, 0.168, 0.168, 0], [0.25, 0.166, 0.16, 0], [0.32, 0.128, 0.115, 0.006], [0.38, 0.075, 0.06, 0.014], [0.47, 0.05, 0.036, 0.02], [0.6, 0.039, 0.025, 0.021], [0.76, 0.026, 0.016, 0.018], [0.9, 0.012, 0.009, 0.012], [0.97, 0.005, 0.005, 0.01]];

/** One side of the tail fin: from the tail's muscle out to a smooth edge. */
function fin(b, t, foot, edge) {
  foot = along(foot, 31); edge = along(edge, 31);
  b.sheet('fin', Array.from({ length: 9 }, (_, i) => foot.map((f, j) => { const v = i / 8, s = mix(f[0], edge[j][0], v); return [X(s), mix(f[1], edge[j][1], v), sway(s, t - 0.04 * v)]; })));
}

/** `legs` 0 to 1: how far the back legs have grown. */
export function build(t = 0, legs = 0) {
  const b = new Body();
  b.floating = true;
  b.tube('body', FORM.map(([s, h, w, y]) => [X(s), y, sway(s, t), w, h]), { axis: [0, 1, 0], k: 0.02, steps: 8 });
  for (const side of [1, -1]) {
    b.eye('eye', b.outside([X(0.105), 0.052, side * 0.1], [-0.2, 0.25, side * 0.94], -0.012), 0.03);
    b.tube('nostril', [[X(0.022), 0.03, side * 0.032, 0.006, 0.006], [X(0.03), 0.034, side * 0.036, 0.006, 0.006]], { k: 0.004, cut: true });
    if (!legs) continue;
    // The back legs grow where the body meets the tail, and trail in the water.
    const kick = 0.03 * Math.sin(TAU * t + side), P = (x, y, z) => [X(0.33) + x * legs, -0.06 + y * legs, side * (0.07 + z * legs)];
    const hip = P(0, 0, 0), knee = P(0.02 + kick, -0.105, 0.075), heel = P(0.15 + kick, -0.13, 0.06), ball = P(0.225 + kick, -0.175, 0.075);
    b.tube('leg', [[...hip, 0.032, 0.03], [...hip.map((v, i) => mix(v, knee[i], 0.5)), 0.033, 0.03], [...knee, 0.021, 0.021]], { k: 0.02 });
    b.tube('leg', [[...knee, 0.021, 0.021], [...knee.map((v, i) => mix(v, heel[i], 0.4)), 0.025, 0.023], [...heel, 0.015, 0.015]], { k: 0.012 });
    b.tube('leg', [[...heel, 0.015, 0.015], [...ball, 0.012, 0.014]], { k: 0.01 });
    for (const [dx, dy, dz] of [[0.02, -0.055, -0.02], [0.05, -0.05, 0], [0.072, -0.035, 0.012], [0.07, -0.012, 0.022], [0.045, 0.006, 0.03]]) b.tube('toe', [[...ball, 0.0085, 0.009], [ball[0] + dx, ball[1] + dy, ball[2] + side * dz, 0.0055, 0.006]], { k: 0.006, steps: 3 });
  }
  fin(b, t, [[0.36, 0.1], [0.5, 0.055], [0.7, 0.045], [0.88, 0.024], [0.97, 0.012]], [[0.37, 0.102], [0.48, 0.108], [0.64, 0.112], [0.82, 0.088], [0.94, 0.045], [1.0, 0.012]]);
  fin(b, t, [[0.38, -0.055], [0.5, -0.018], [0.7, -0.008], [0.88, 0.002], [0.97, 0.008]], [[0.385, -0.06], [0.48, -0.07], [0.64, -0.078], [0.82, -0.058], [0.94, -0.024], [1.0, 0.008]]);
  return b;
}

export const mats = { skin: { color: '#5d6a30', gloss: 0.55 }, belly: { color: '#b9ab74', gloss: 0.45 }, fin: { color: '#a3a860', gloss: 0.4, thin: 0.45, step: 1.6 }, gold: { color: '#d2a53a', gloss: 0.95 }, dark: { color: '#0b0b08', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) < e.r * 0.6 ? 'dark' : 'gold'; }
  if (name === 'nostril') return ['skin', 0.4];
  const s = p[0] + 0.5, spot = clamp((Math.sin(s * 47 + 2 * Math.sin(p[1] * 31)) * Math.sin(p[1] * 53 + p[2] * 40 + 2 * Math.sin(s * 23)) - 0.4) / 0.3);
  if (name === 'fin') return ['fin', 1 - 0.45 * spot];
  if (name === 'leg' || name === 'toe') return ['skin', 1.25 - 0.4 * spot];
  if (s < 0.045 && Math.abs(p[1] + 0.03) < 0.006) return ['skin', 0.25]; // the small mouth
  if (s < 0.4 && p[1] < -0.055 + 0.01 * Math.sin(s * 40)) return 'belly';
  return ['skin', (1 - 0.42 * spot) * (s > 0.42 ? 1.2 : 1)];
}
export const creature = { view: { from: [-1.5, 0.75, 3.1], to: [0.0, 0.0, 0], fov: 17, size: 1000 }, motion: { seconds: 1.1, frames: 20 }, still: 0.3, floating: true, build, mats, paint, base: 'skin', cell: 0.006 };
