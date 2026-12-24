/** A wild brown rabbit facing left. It sits and twitches its nose, then makes one hop. Drawn at about four times life size. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, loop, mix } from '../../kit/legs.mjs';

// The hop: it leans down, the long back feet push, the body stretches, the front feet land, and the back feet swing in under it.
const rise = loop([[0, 0], [0.2, 0], [0.42, 0], [0.5, -0.03], [0.58, 0.1], [0.67, 0.24], [0.76, 0.16], [0.85, 0.02], [0.93, 0]]), lean = loop([[0, 0], [0.2, 0], [0.42, 0], [0.5, -3], [0.59, 13], [0.68, 5], [0.77, -11], [0.86, -5], [0.94, 0]]), long = loop([[0, 0], [0.2, 0], [0.46, 0], [0.6, 0.8], [0.68, 1], [0.78, 0.6], [0.9, 0.05], [0.95, 0]]);
const backX = loop([[0, 0.2], [0.25, 0.2], [0.5, 0.2], [0.58, 0.3], [0.65, 0.52], [0.74, 0.44], [0.84, 0.16], [0.92, 0.19]]), backY = loop([[0, 0], [0.25, 0], [0.49, 0], [0.57, 0.02], [0.65, 0.2], [0.74, 0.3], [0.83, 0.08], [0.89, 0], [0.95, 0]]), tilt = loop([[0, 0], [0.25, 0], [0.49, 0], [0.57, 40], [0.65, 72], [0.74, 48], [0.83, 0], [0.92, 0]]);
const foreX = loop([[0, -0.38], [0.25, -0.38], [0.46, -0.38], [0.56, -0.36], [0.66, -0.56], [0.75, -0.62], [0.83, -0.46], [0.92, -0.38]]), foreY = loop([[0, 0], [0.25, 0], [0.47, 0], [0.56, 0.12], [0.66, 0.26], [0.75, 0.1], [0.81, 0], [0.92, 0]]);

export function build(t = 0) {
  const b = new Body(), up = rise(t), L = long(t), F = frame([0, 0.42 + up], lean(t)), T = (name, st, q) => b.tube(name, st.map(([x, y, z, r, w]) => [...F(-x, y - 0.42, z), r, w]), { k: 0.06, steps: 10, ...q });
  // A sitting rabbit is hunched, highest over its back legs. In the air it stretches out.
  T('body', [[-0.45 - 0.06 * L, 0.45, 0, 0.15, 0.125], [-0.32 - 0.04 * L, 0.44, 0, 0.215, 0.175], [-0.1, 0.45 - 0.02 * L, 0, 0.255 - 0.03 * L, 0.21], [0.14, 0.45 - 0.03 * L, 0, 0.29 - 0.05 * L, 0.24], [0.34 + 0.04 * L, 0.385, 0, 0.255 - 0.03 * L, 0.225], [0.49 + 0.07 * L, 0.32 + 0.03 * L, 0, 0.14, 0.14]]);
  T('neck', [[-0.38, 0.52, 0, 0.17, 0.135], [-0.5 - 0.03 * L, 0.63 - 0.03 * L, 0, 0.135, 0.115]], { k: 0.08 });
  const at = F(0.56 + 0.05 * L, 0.29 - 0.05 * L), H = frame(at, -14 + lean(t) * 0.3), G = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.035, steps: 7, ...q }), sniff = 0.005 * Math.sin(TAU * t * 6);
  G('head', [[-0.04, 0.0, 0, 0.125, 0.112], [0.06, 0.01, 0, 0.132, 0.115], [0.16, -0.015, 0, 0.108, 0.092], [0.24, -0.035, 0, 0.075, 0.066]]);
  G('head', [[0.06, -0.07, 0, 0.07, 0.08], [0.2, -0.085, 0, 0.045, 0.052]], { k: 0.04 });
  G('nose', [[0.302, -0.018 + sniff, 0, 0.0155, 0.022]], { k: 0.012 });
  for (const s of [1, -1]) {
    G('puff', [[0.245, -0.06 + sniff * 0.7, s * 0.03, 0.045, 0.04]], { k: 0.025 });
    b.eye('eye', b.outside(H(0.105, 0.03, s * 0.05), [-0.22, 0.08, s * 0.97], -0.018), 0.0335);
    const back = 22 * L, turn = 0.05 * Math.sin(TAU * t + s) * (1 - L), E = frame(H(-0.045, 0.1, s * 0.055), 108 + back + (s > 0 ? 0 : -7));
    b.loft('ear', Array.from({ length: 18 }, (_, i) => { const q = i / 17, w = 0.064 * Math.sin(Math.PI * (0.13 + 0.84 * q ** 0.85)) ** 0.75 + 0.002; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.5 * (c > 0 ? -0.55 * c : c); return E(0.42 * q, -0.02 * q - deep * 0.5 + x * w * 0.8, s * (0.03 * Math.sin(q * 2) + turn * q + deep * 0.85 + x * w * 0.35)); }); }));
    for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.2, r = b.outside(H(0.255 + 0.01 * (i % 2), -0.052 - 0.008 * (i - 2), s * 0.03), [-0.1, 0, s], -0.002); b.lock('whisker', [r, [r[0] - 0.01, r[1] + 0.012 + a * 0.06, r[2] + s * 0.09], [r[0] + 0.03, r[1] - 0.012 + a * 0.18, r[2] + s * 0.19]], 0.002, { n: 7, flat: 1, tip: 0.3, root: 1 }); }
    // Front leg: slim and straight, one a little ahead of the other.
    const sh = F(0.34, -0.08, s * 0.1), fx = foreX(t) + (s > 0 ? -0.03 : 0.03), fy = foreY(t), wrist = [fx + 0.03, 0.075 + fy, s * 0.085], el = joint(sh, wrist, 0.2, 0.2, 1);
    b.tube('arm', [[sh[0], sh[1] + 0.03, s * 0.12, 0.12, 0.075], [el[0], el[1], s * 0.1, 0.06, 0.05], [mix(el[0], wrist[0], 0.6), mix(el[1], wrist[1], 0.6), s * 0.09, 0.041, 0.038], [...wrist, 0.036, 0.036]], { k: 0.05, steps: 6 });
    b.tube('paw', [[...wrist, 0.034, 0.036], [fx - 0.03, 0.034 + fy, s * 0.087, 0.031, 0.04], [fx - 0.065, 0.028 + fy, s * 0.087, 0.024, 0.034]], { k: 0.02 });
    // Back leg: a big round thigh over a long flat foot.
    const hip = F(-0.24, -0.02, s * 0.14), heel = [backX(t) + 0.21, 0.06 + backY(t), s * 0.17], a = (tilt(t) * Math.PI) / 180, toe = (k, h = 0) => [heel[0] - k * Math.cos(a) - h * Math.sin(a), Math.max(0.028, heel[1] - 0.026 - k * Math.sin(a) + h * Math.cos(a)), s * (0.17 + 0.05 * k)], kn = joint(hip, heel, 0.3, 0.33, -1);
    b.tube('thigh', [[hip[0] + 0.02, hip[1] + 0.02, s * 0.14, 0.21 - 0.03 * L, 0.115], [mix(hip[0], kn[0], 0.55), mix(hip[1], kn[1], 0.55), s * 0.185, 0.165 - 0.03 * L, 0.095], [kn[0], kn[1], s * 0.19, 0.085, 0.065]], { k: 0.06, steps: 7 });
    b.tube('shin', [[kn[0], kn[1], s * 0.19, 0.075, 0.06], [mix(kn[0], heel[0], 0.6), mix(kn[1], heel[1], 0.6), s * 0.18, 0.055, 0.046], [...heel, 0.043, 0.04]], { k: 0.04 });
    b.tube('foot', [[...heel, 0.043, 0.04], [...toe(0.14), 0.034, 0.042], [...toe(0.29), 0.034, 0.052], [...toe(0.36), 0.024, 0.04]], { k: 0.025, steps: 6 });
  }
  const tail = F(-0.5 - 0.07 * L, 0.0 + 0.03 * L);
  b.tail = tail;
  b.tube('tail', [[tail[0] - 0.02, tail[1] - 0.03, 0, 0.075, 0.07], [tail[0] + 0.055, tail[1] + 0.02, 0, 0.082, 0.075], [tail[0] + 0.09, tail[1] + 0.07, 0, 0.05, 0.05]], { k: 0.03 });
  return b;
}

export const mats = { coat: { color: '#80684e', gloss: 0.12 }, white: { color: '#cbc3b6', gloss: 0.1 }, pink: { color: '#9d756a', gloss: 0.3 }, eye: { color: '#120a07', gloss: 0.96 }, whisker: { color: '#ddd6ca', gloss: 0.2 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye' || name === 'whisker') return name;
  if (name === 'nose') return 'pink';
  const h = 1 + 0.1 * hair(p[0] * 1.1 + 0.4 * p[1], p[1] * 1.1 + 0.6 * p[2]);
  if (name === 'tail') return p[1] - body.tail[1] - 0.9 * (p[0] - body.tail[0]) > 0.0 ? ['coat', 0.9 * h] : ['white', h];
  if (name === 'ear') return up > 0.3 && u > 0.05 && u < 0.93 ? ['pink', 0.85] : ['coat', u > 0.93 ? 0.45 : 0.95];
  if (name === 'puff') return ['coat', 1.35 * h];
  const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)), ring = name === 'head' ? ease(clamp(1.9 - Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) / e.r / 1.05)) : 0;
  const nape = name === 'neck' ? 0.12 : 0, low = /paw|foot/.test(name) ? 0.22 : ease(clamp((0.24 - p[1]) / 0.12)) * 0.35;
  return ['coat', h * (1 + 0.45 * ring + low - nape - 0.18 * ease(clamp((up - 0.5) / 0.4)) * (name === 'body' ? 1 : 0))];
}
export const creature = { view: { from: [-4.8, 1.9, 7.2], to: [-0.02, 0.55, 0], fov: 12.5, size: 1000 }, motion: { seconds: 1.7, frames: 26 }, still: 0.1, step: 0.055, fill: 0.22, build, mats, paint, base: 'coat', cell: 0.0082 };
export { views } from './views.mjs';
