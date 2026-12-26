/** A tabby kitten walking to the left: the body of the grown tabby (specs/cat) made short and low, with a kitten's own round head, big eyes and big ears. */
import { frame } from '../../kit/flesh.mjs';
import { TAU } from '../../kit/legs.mjs';
import { inFrame, reshaped } from '../../kit/critters.mjs';
import { build as cat, creature as grown, mats as catMats, paint as catPaint } from '../cat/model.mjs';

const SHORT = 0.58, LOW = 0.62, HEAD = /^(head|chin|nose|lip|eye|ear|whisker)$/;
const low = (y) => (y < 0.62 ? y * LOW : 0.62 * LOW + (y - 0.62) * 0.94);
export function build(t = 0) {
  const b = cat(t);
  b.tubes = b.tubes.filter((p) => !HEAD.test(p.name)); b.meshes = b.meshes.filter((p) => !HEAD.test(p.name)); b.eyes = [];
  reshaped(b, (p, name) => {
    if (name === 'tail') return [0.62 * SHORT + (p[0] - 0.62) * 0.55, low(0.98) + (p[1] - 0.98) * 0.5, p[2], 1];
    return [p[0] * SHORT, low(p[1]), p[2] * 0.96, name === 'neck' ? 1.1 : name === 'trunk' ? 0.9 : 1.1];
  });
  const H = frame([-0.5, 0.93 + 0.006 * Math.cos(2 * TAU * t)], -4), T = inFrame(b, H, 0.035);
  T('head', [[-0.06, 0.0, 0, 0.185, 0.19], [0.04, 0.01, 0, 0.195, 0.212], [0.12, -0.01, 0, 0.16, 0.18]], { steps: 7 });
  T('head', [[0.17, -0.035, 0, 0.1, 0.1], [0.235, -0.055, 0, 0.06, 0.056]], { k: 0.05 });
  T('chin', [[0.18, -0.12, 0, 0.055, 0.07], [0.235, -0.125, 0, 0.035, 0.04]], { k: 0.03 });
  T('nose', [[0.287, -0.045, 0, 0.017, 0.027]], { k: 0.008 });
  for (const s of [1, -1]) {
    T('chin', [[0.2, -0.085, s * 0.045, 0.052, 0.052], [0.25, -0.082, s * 0.032, 0.04, 0.04]], { k: 0.018 });
    T('head', [[0.06, -0.06, s * 0.125, 0.09, 0.07]], { k: 0.05 });
    T('lip', [[0.2, -0.125, s * 0.075, 0.004, 0.014], [0.25, -0.115, s * 0.045, 0.004, 0.014], [0.285, -0.095, s * 0.012, 0.004, 0.012]], { k: 0.005, cut: true });
    b.eye('eye', b.outside(H(0.17, 0.03, s * 0.085), [-0.68, 0.05, s * 0.72], -0.032), 0.05);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { // the mother's upright cone, wider at the foot
      const q = i / 11, w = 0.12 * (1 - q) ** 0.72 + 0.003;
      return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.42 * (c > 0 ? -0.5 * c : c); return H(0.0 + deep * 0.62 - x * w * 0.78 + 0.02 * q, 0.11 + 0.23 * q - 0.05 * x * (1 - q), s * (0.135 + 0.03 * q + deep * 0.78 + x * w * 0.62)); });
    }));
    for (let i = 0; i < 4; i++) { const a = (i - 1.5) * 0.24, root = b.outside(H(0.225, -0.08 - 0.012 * (i - 1.5), s * 0.06), [-0.2, 0, s * 0.98], -0.002); b.lock('whisker', [root, [root[0] - 0.04, root[1] + 0.015 + a * 0.05, root[2] + s * 0.1], [root[0], root[1] - 0.01 + a * 0.18, root[2] + s * 0.22]], 0.002, { n: 8, flat: 1, tip: 0.35, root: 1 }); }
  }
  return b;
}
export const mats = { ...catMats, coat: { color: '#958a7c', gloss: 0.18 }, iris: { color: '#5b8fb8', gloss: 0.95 } };
/** The coat's marks are the mother's, read at the spot this one came from. */
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)), s = Math.sign(e.at[2]), d = [0, 1, 2].map((i) => (p[i] - e.at[i]) / e.r), a = d[0] * s * 0.72 + d[2] * 0.69; return Math.hypot(a, d[1]) < 0.46 || Math.hypot(a, d[1]) > 0.9 ? 'pupil' : 'iris'; }
  if (HEAD.test(name)) return catPaint(name, u, up, side, [-0.8 + (p[0] + 0.5) / 1.4, 1.14 + (p[1] - 0.93) / 1.4, p[2] / 1.4], body);
  return catPaint(name, u, up, side, [p[0] / SHORT, p[1] < 0.62 * LOW ? p[1] / LOW : 0.62 + (p[1] - 0.62 * LOW) / 0.94, p[2]], body);
}
export const creature = { ...grown, view: { from: [-5.4, 1.9, 7.8], to: [-0.14, 0.62, 0], fov: 12.2, size: 1000 }, build, mats, paint };
