/** A grey tabby cat walking to the left with its tail up. Drawn at about four and a half times life size, as legs.mjs asks. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.6, pastern: 0.045, lift: 0.8, curl: 0.85, hoof: 1.02, down: 0.64, follow: 1.9,
  fore: { blade: [-0.36, 1.03], point: [-0.53, 0.8], elbow: [-0.36, 0.62], bones: [0.34, 0.17], toe: -0.4, wide: 0.125, z: 0.075, flesh: 0.74, bone: 0.86 },
  hind: { hip: [0.5, 0.86], bones: [0.33, 0.35, 0.22], toe: 0.54, wide: 0.13, z: 0.085, flesh: 0.86, bone: 0.84 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.008 * Math.cos(2 * TAU * (t + 0.1)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]), roll = Math.sin(TAU * t) * 0.012;
  b.dy = dy;
  b.tube('trunk', Y([[-0.56, 0.86, 0, 0.13, 0.1], [-0.44, 0.86, 0, 0.2, 0.145], [-0.25, 0.86, 0, 0.225, 0.17], [0.0, 0.855, 0, 0.23, 0.185], [0.25, 0.875, 0, 0.225, 0.18], [0.46, 0.9, 0, 0.205, 0.16], [0.6, 0.89, 0, 0.16, 0.125], [0.67, 0.88, 0, 0.09, 0.08]]), { k: 0.05, steps: 12 });
  const o = [-0.8, 1.14 + dy * 0.3], H = frame(o, -6), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, ...q }); // a walking cat holds its head level
  b.tube('neck', [[-0.42, 0.93 + dy, 0, 0.18, 0.125], [-0.58, 1.02 + dy, 0, 0.16, 0.13], [-0.74, 1.1 + dy * 0.5, 0, 0.142, 0.135]], { k: 0.07, steps: 10 });
  T('head', [[-0.03, -0.005, 0, 0.14, 0.145], [0.06, 0.005, 0, 0.142, 0.16], [0.15, -0.01, 0, 0.115, 0.13]], { steps: 7 });
  T('head', [[0.17, -0.03, 0, 0.082, 0.078], [0.255, -0.045, 0, 0.048, 0.046]], { k: 0.05 }); // bridge of the nose
  T('chin', [[0.17, -0.105, 0, 0.045, 0.06], [0.245, -0.11, 0, 0.032, 0.036]], { k: 0.03 });
  T('nose', [[0.302, -0.036, 0, 0.0135, 0.022]], { k: 0.008 });
  for (const s of [1, -1]) {
    T('chin', [[0.21, -0.072, s * 0.036, 0.042, 0.042], [0.268, -0.07, s * 0.027, 0.034, 0.033]], { k: 0.018 }); // whisker pad
    T('head', [[0.06, -0.05, s * 0.1, 0.075, 0.055]], { k: 0.05 }); // cheek
    T('lip', [[0.17, -0.105, s * 0.075, 0.004, 0.014], [0.225, -0.1, s * 0.052, 0.004, 0.014], [0.292, -0.09, s * 0.014, 0.004, 0.012]], { k: 0.005, cut: true });
    const E = b.outside(H(0.17, 0.028, s * 0.05), [-0.62, 0.05, s * 0.78], -0.0215);
    b.eye('eye', E, 0.033);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { // an upright cone, open to the front
      const q = i / 11, w = 0.098 * (1 - q) ** 0.72 + 0.003;
      return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.42 * (c > 0 ? -0.5 * c : c); return H(0.0 + deep * 0.62 - x * w * 0.78 + 0.02 * q, 0.075 + 0.2 * q - 0.05 * x * (1 - q), s * (0.1 + 0.025 * q + deep * 0.78 + x * w * 0.62)); });
    }));
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2, root = b.outside(H(0.225 + 0.012 * (i % 2), -0.062 - 0.011 * (i - 2), s * 0.04), [-0.2, 0, s * 0.98], -0.002); b.lock('whisker', [root, [root[0] - 0.05, root[1] + 0.02 + a * 0.06, root[2] + s * 0.12], [root[0] - 0.01, root[1] - 0.01 + a * 0.2, root[2] + s * 0.27]], 0.0021, { n: 8, flat: 1, tip: 0.35, root: 1 }); }
  }
  legs(b, t, (x) => dy + (x < 0 ? roll : -roll), LEGS);
  const w = (q) => 0.09 * q * Math.sin(TAU * t - 2.2 * q);
  b.tube('tail', [[0.62, 0.98, 0, 0.05, 0.05], [0.76, 1.04, w(0.15), 0.046, 0.046], [0.88, 1.18, w(0.35), 0.043, 0.043], [0.93, 1.36, w(0.6), 0.041, 0.041], [0.96, 1.52, w(0.8), 0.038, 0.038], [1.05, 1.63, w(1), 0.027, 0.027], [1.1, 1.645, w(1.05), 0.014, 0.014]].map(p => [p[0] + p[2] * 0.4, p[1] + dy, ...p.slice(2)]), { k: 0.045, steps: 8 });
  return b;
}

export const mats = { coat: { color: '#857a6e', gloss: 0.22 }, stripe: { color: '#463d36', gloss: 0.26 }, pale: { color: '#b3a99c', gloss: 0.2 }, pink: { color: '#86716a', gloss: 0.4 }, iris: { color: '#7c8240', gloss: 0.95 }, pupil: { color: '#0a0a0a', gloss: 0.95 }, whisker: { color: '#e4e0d8', gloss: 0.2 } };
/** How dark a stripe is at `v`: it fades in and out, because dark and pale hairs mix at its edge. */
const band = (v, wide = 0.1) => ease(clamp((Math.sin(v) - (1 - 5.5 * wide)) / 0.9 + 0.25 * (wide > 0)));
/** Fine streaks where locks of short hair lie over each other. `a` runs along the hair and `b` across it. */
const hair = (a, b) => Math.sin(b * 95 + 2.2 * Math.sin(a * 19 + b * 11)) * Math.sin(a * 27 + 2 * Math.sin(b * 37)) + 0.5 * Math.sin(b * 170 + 3 * Math.sin(a * 31));
const coat = (dark, a, b, pale = 0) => ['coat', (1 - 0.6 * dark) * (1 + 0.075 * hair(a, b)) * (1 + 0.45 * pale)];
export function paint(name, u, up, side, p, body) {
  const y = p[1] - (body.dy ?? 0), wave = 1.2 * Math.sin(8 * y + 5 * p[0]) + 0.5 * Math.sin(5.3 * p[0] + p[2] * 4) + 0.5 * Math.sin(23 * y + 11 * p[0]), broken = 0.5 + 0.5 * Math.sin(y * 31 + p[0] * 13 + 2 * Math.sin(p[0] * 17));
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.hypot(c.at[0] - p[0], c.at[1] - p[1], c.at[2] - p[2]) < Math.hypot(a.at[0] - p[0], a.at[1] - p[1], a.at[2] - p[2]) ? c : a)), s = Math.sign(e.at[2]), d = [0, 1, 2].map(i => (p[i] - e.at[i]) / e.r), g = [-0.72, 0.02, s * 0.69], a = d[0] * g[2] - d[2] * g[0]; return Math.abs(a) < 0.27 - 0.32 * d[1] ** 2 ? 'pupil' : Math.hypot(a, d[1]) > 0.86 ? 'pupil' : 'iris'; }
  if (name === 'nose') return 'pink';
  if (name === 'lip') return ['stripe', 0.6];
  if (name === 'chin') return 'pale';
  if (name === 'whisker') return 'whisker';
  if (name === 'ear') return up > 0.35 && u > 0.08 && u < 0.86 ? ['pink', 0.62] : 'coat';
  if (name === 'tail') return coat(Math.max(band(u * 46, 0.13), ease(clamp((u - 0.86) / 0.08))), u, side * 0.2);
  if (name === 'head') { // the M on the brow, and lines back from the eyes
    const z = Math.abs(p[2]), brow = clamp((p[1] - 1.17) / 0.06);
    return coat(Math.max(brow * band(z * 92 + 1.2, 0.1), clamp((z - 0.09) / 0.03) * (1 - brow) * band((p[1] + p[0] * 0.3) * 62, 0.09 * ease(clamp((p[0] + 0.95) / 0.09)))), p[0], p[1] + z);
  }
  if (/paw|claw|cannon|tendon|fetlock|pastern/.test(name)) return coat(0, y, p[0] + p[2], 0.2);
  if (/foreleg|knee|gaskin|hock|cord/.test(name)) return coat(0.8 * clamp((0.5 - y) / 0.05) * band(y * 47 + p[0] * 8, 0.09), y, p[0] + p[2]);
  const back = ease(clamp(1 - (Math.abs(p[2]) - 0.02) / 0.04)) * clamp((y - 0.98) / 0.04), low = ease(clamp((0.74 - y) / 0.08)) * (/trunk/.test(name) ? 1 : 0);
  return coat(Math.max(back, (1 - low) * ease(clamp((y - 0.58) / 0.2)) * band(p[0] * 46 + wave, 0.065 + 0.065 * broken)), p[0] + 0.4 * y, y, low);
}
export const creature = { view: { from: [-5.4, 1.9, 7.8], to: [0.08, 0.8, 0], fov: 15.5, size: 1000 }, motion: { seconds: 1.0, frames: 20 }, still: 0.36, step: 0.06, fill: 0.2, build, mats, paint, base: 'coat', cell: 0.0092 };
