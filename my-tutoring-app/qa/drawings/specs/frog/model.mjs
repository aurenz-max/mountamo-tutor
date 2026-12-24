/** A green pond frog facing left. It sits and breathes, then jumps. Drawn at about twelve times life size. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, loop, mix } from '../../kit/legs.mjs';

// One jump: it crouches, its back legs open like springs, they fold again in the air, and the front feet land first.
const rise = loop([[0, 0.27], [0.2, 0.27], [0.4, 0.27], [0.49, 0.22], [0.56, 0.52], [0.63, 0.93], [0.7, 1.02], [0.77, 0.86], [0.84, 0.46], [0.89, 0.24], [0.95, 0.265]]), lean = loop([[0, 25], [0.2, 25], [0.4, 25], [0.49, 31], [0.58, 52], [0.7, 26], [0.8, 4], [0.88, 12], [0.95, 24]]);
const heelX = loop([[0, 0.17], [0.25, 0.17], [0.5, 0.17], [0.56, 0.28], [0.63, 0.66], [0.7, 0.6], [0.78, 0.3], [0.88, 0.17]]), heelY = loop([[0, 0.055], [0.25, 0.055], [0.48, 0.055], [0.56, 0.2], [0.63, 0.36], [0.7, 0.56], [0.78, 0.58], [0.88, 0.07], [0.93, 0.055]]), turn = loop([[0, 180], [0.25, 180], [0.48, 180], [0.56, 232], [0.63, 285], [0.7, 290], [0.78, 225], [0.88, 182], [0.94, 180]]);
const handX = loop([[0, -0.44], [0.25, -0.44], [0.48, -0.44], [0.56, -0.34], [0.64, -0.12], [0.72, -0.22], [0.8, -0.5], [0.88, -0.48], [0.94, -0.44]]), handY = loop([[0, 0.03], [0.25, 0.03], [0.48, 0.03], [0.56, 0.2], [0.64, 0.76], [0.72, 0.76], [0.8, 0.36], [0.86, 0.04], [0.93, 0.03]]);

/** Toes from a heel or a wrist: `d` is the way they point in the side plane, `flat` spreads them sideways. */
function toes(b, name, at, deg, side, list, r, web) {
  const a = (deg * Math.PI) / 180, f = [Math.cos(a), Math.sin(a)], tips = list.map(([ang, len]) => { const q = (ang * Math.PI) / 180, fw = Math.cos(q) * len; return [at[0] + f[0] * fw, at[1] + f[1] * fw, at[2] + side * Math.sin(q) * len]; });
  const n = [-f[1] * (f[0] < 0 ? -1 : 1), Math.abs(f[0])];
  tips.forEach((p, i) => { const m = [0, 1, 2].map(k => mix(at[k], p[k], 0.55)); b.tube(name, [[...at, r * 1.25, r * 1.3], [m[0] + n[0] * 0.012, m[1] + n[1] * 0.012, m[2], r * 0.85, r * 0.85], [...p, r * 0.8, r * 0.95]], { k: 0.012, steps: 4 }); });
  if (web) for (let i = 0; i + 1 < tips.length; i++) b.sheet('web', Array.from({ length: 6 }, (_, u) => Array.from({ length: 7 }, (_, v) => { const s = v / 6, k = (u / 5) * (0.88 - 0.3 * Math.sin(Math.PI * s)); return [0, 1, 2].map(c => mix(at[c], mix(tips[i][c], tips[i + 1][c], s), k)); })));
}

export function build(t = 0) {
  const b = new Body(), F = frame([0.3, rise(t)], lean(t)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...F(f, u, z), r, w]), { k: 0.05, steps: 9, ...q });
  const calm = clamp(1 - (rise(t) - 0.27) * 6), gulp = 0.5 + 0.5 * Math.sin(TAU * t * 5);
  b.F = F;
  T('body', [[-0.1, -0.01, 0, 0.09, 0.1], [0.02, 0.01, 0, 0.17, 0.19], [0.2, 0.03, 0, 0.215, 0.26], [0.42, 0.03, 0, 0.22, 0.29], [0.62, 0.02, 0, 0.195, 0.28], [0.8, 0.01, 0, 0.155, 0.25], [0.93, -0.01, 0, 0.105, 0.19], [1.0, -0.02, 0, 0.055, 0.12]]);
  T('body', [[0.12, 0.2, 0, 0.05, 0.09], [0.3, 0.235, 0, 0.04, 0.07], [0.55, 0.2, 0, 0.04, 0.09]], { k: 0.09 }); // the bend of the back
  T('throat', [[0.62, -0.13, 0, 0.09 + 0.018 * gulp * calm, 0.19], [0.8, -0.1, 0, 0.065 + 0.016 * gulp * calm, 0.16]], { k: 0.06 });
  for (const s of [1, -1]) {
    T('body', [[0.7, 0.135, s * 0.165, 0.085, 0.075], [0.76, 0.13, s * 0.165, 0.08, 0.07]], { k: 0.04 }); // the eyes sit on top of the head
    T('fold', [[0.66, 0.15, s * 0.21, 0.016, 0.018], [0.4, 0.185, s * 0.18, 0.015, 0.018], [0.08, 0.15, s * 0.12, 0.012, 0.014]], { k: 0.025 });
    T('nostril', [[0.965, 0.05, s * 0.055, 0.009, 0.01]], { k: 0.006, cut: true });
    b.eye('eye', b.outside(F(0.735, 0.15, s * 0.17), [-0.25, 0.18, s * 0.95], -0.03), 0.062);
    // Back leg: thigh, shin and a long foot.
    const hip = F(0.0, 0.03, s * 0.13), heel = [heelX(t), heelY(t), s * 0.36], kn = joint(hip, heel, 0.43, 0.42, -1), open = clamp(Math.hypot(heel[0] - hip[0], heel[1] - hip[1]) / 0.8), knee = [kn[0], kn[1], s * mix(0.42, 0.3, open)];
    const M = (p, q, k, dz = 0) => [mix(p[0], q[0], k), mix(p[1], q[1], k), mix(p[2], q[2], k) + dz];
    b.tube('thigh', [[...hip, 0.12, 0.1], [...M(hip, knee, 0.4, s * 0.02), 0.125, 0.1], [...M(hip, knee, 0.8), 0.085, 0.075], [...knee, 0.058, 0.056]], { k: 0.04, steps: 7 });
    b.tube('shin', [[...knee, 0.056, 0.054], [...M(knee, heel, 0.35, s * 0.01), 0.076, 0.068], [...M(knee, heel, 0.75), 0.05, 0.047], [...heel, 0.043, 0.042]], { k: 0.025, steps: 7 });
    const a = (turn(t) * Math.PI) / 180, ball = [heel[0] + 0.2 * Math.cos(a), heel[1] + 0.2 * Math.sin(a) - 0.018, heel[2] + s * 0.05];
    b.tube('foot', [[...heel, 0.043, 0.042], [...M(heel, ball, 0.5), 0.032, 0.036], [...ball, 0.028, 0.04]], { k: 0.02 });
    toes(b, 'foot', ball, turn(t), s, [[-22, 0.2], [0, 0.27], [20, 0.31], [42, 0.25], [66, 0.17]], 0.019, true);
    // Front leg, turned in a little.
    const sh = F(0.56, -0.1, s * 0.2), hand = [handX(t), handY(t), s * 0.27], el = joint(sh, hand, 0.2, 0.2, 1), elbow = [el[0], el[1], s * 0.34];
    b.tube('arm', [[...sh, 0.08, 0.075], [...M(sh, elbow, 0.55), 0.064, 0.06], [...elbow, 0.05, 0.05]], { k: 0.04 });
    b.tube('arm', [[...elbow, 0.05, 0.05], [...M(elbow, hand, 0.4), 0.054, 0.05], [...hand, 0.034, 0.036]], { k: 0.025 });
    toes(b, 'hand', hand, 180 + clamp((hand[1] - 0.05) * 3) * 70, s, [[-48, 0.12], [-12, 0.155], [20, 0.16], [58, 0.13]], 0.0185, false);
  }
  return b;
}

export const mats = { skin: { color: '#50662b', gloss: 0.44 }, belly: { color: '#b3ad86', gloss: 0.36 }, web: { color: '#65703a', gloss: 0.4 }, gold: { color: '#c79a2c', gloss: 0.95 }, dark: { color: '#0b0b08', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)), s = Math.sign(e.at[2]), d = p.map((v, i) => (v - e.at[i]) / e.r), g = [-0.5, 0.05, s * 0.86], a = d[0] * g[2] - d[2] * g[0]; return Math.hypot(a / 0.52, d[1] / 0.3) < 1 || Math.hypot(a, d[1]) > 0.9 ? 'dark' : 'gold'; }
  if (name === 'web') return 'web';
  if (name === 'throat') return 'belly';
  if (name === 'nostril') return ['skin', 0.35];
  if (name === 'body' || name === 'fold') {
    const o = body.F(0, 0, 0), x = body.F(1, 0, 0), y = body.F(0, 1, 0), v = [p[0] - o[0], p[1] - o[1]], f = v[0] * (x[0] - o[0]) + v[1] * (x[1] - o[1]), h = v[0] * (y[0] - o[0]) + v[1] * (y[1] - o[1]), z = Math.abs(p[2]);
    if (name === 'fold') return ['skin', 1.22];
    if (f > 0.58 && Math.abs(h + 0.052) < 0.0075) return ['skin', 0.22]; // the mouth
    if (h < -0.06 - 0.04 * (f < 0.6 ? 1 : 0) + 0.008 * Math.sin(f * 40)) return 'belly';
    if (Math.hypot(f - 0.6, h - 0.045) < 0.052 && z > 0.2) return ['skin', Math.hypot(f - 0.6, h - 0.045) < 0.036 ? 0.82 : 0.55];
    const spots = ease(clamp((Math.sin(f * 17 + 1.5 * Math.sin(p[2] * 13)) * Math.sin(p[2] * 21 + 2 * Math.sin(f * 9) + 0.8) - 0.42) / 0.25));
    const grain = 1 + 0.07 * Math.sin(f * 83 + 3 * Math.sin(p[2] * 41)) * Math.sin(p[2] * 77 + 3 * Math.sin(f * 37)); // small bumps in the skin
    return ['skin', (1 - 0.55 * spots) * grain * (1 + 0.2 * clamp(f - 0.6))];
  }
  if (name === 'thigh' || name === 'shin') return ['skin', 1 - 0.45 * ease(clamp((Math.sin(u * 19 + 0.6) - 0.35) / 0.4)) * clamp(up + 0.75)];
  return ['skin', 1.08];
}
export const creature = { view: { from: [-5.2, 2.3, 6.6], to: [-0.02, 0.33, 0], fov: 14.5, size: 1000 }, motion: { seconds: 1.8, frames: 28 }, still: 0.1, step: 0.05, fill: 0.22, build, mats, paint, base: 'skin', cell: 0.0085 };
export { views } from './views.mjs';
