/** A bay riding horse, 1.6 m at the withers, walking. It faces left and its left side faces the child. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';
import { linear } from '../../kit/light.mjs';

export const LEGS = {
  fore: { blade: [-0.36, 1.42], point: [-0.66, 1.12], elbow: [-0.46, 0.93], bones: [0.45, 0.3], toe: -0.58 },
  hind: { hip: [0.56, 1.27], bones: [0.37, 0.43, 0.38], toe: 0.54 },
};

const WALK = { rise: (t) => 0.014 * Math.cos(2 * TAU * (t + 0.1)), nod: (t) => Math.cos(2 * TAU * (t - 0.06)), pitch: () => 0, reach: () => 0, wind: 0, legs: LEGS };
/** `gait` changes how it moves; the body is the same horse. */
export function build(t = 0, gait = WALK) {
  const b = new Body(), dy = gait.rise(t), tip = gait.pitch(t), nod = gait.nod(t), up = (x) => dy + tip * x, reach = gait.reach(t), W = gait.wind; // the head drops as each forefoot takes weight
  const roll = 0.012 * Math.sin(TAU * t);
  b.tube('trunk', [[-0.71, 1.17, 0, 0.11, 0.1], [-0.635, 1.17, 0, 0.21, 0.155], [-0.5, 1.175, 0, 0.31, 0.19], [-0.3, 1.17, 0, 0.345, 0.225], [-0.05, 1.172, 0, 0.345, 0.262], [0.2, 1.19, 0, 0.332, 0.275], [0.42, 1.225, 0, 0.295, 0.26], [0.6, 1.262, 0, 0.283, 0.24], [0.76, 1.27, 0, 0.24, 0.2], [0.87, 1.27, 0, 0.14, 0.12]].map(p => [p[0], p[1] + up(p[0]), p[2] + roll * (p[0] - 0.1), p[3], p[4]]), { k: 0.05, steps: 12 });
  b.tube('withers', [[-0.66, 1.42, 0, 0.1, 0.07], [-0.42, 1.49, 0, 0.1, 0.06], [-0.18, 1.46, 0, 0.08, 0.07], [0.05, 1.42, 0, 0.07, 0.08]].map(p => [p[0], p[1] + up(p[0]), ...p.slice(2)]), { k: 0.08 });
  for (const s of [1, -1]) {
    b.tube('croup', [[0.34, 1.34 + up(0.34), s * 0.13, 0.1, 0.1], [0.56, 1.395 + up(0.56), s * 0.115, 0.125, 0.11], [0.76, 1.36 + up(0.76), s * 0.09, 0.1, 0.09]], { k: 0.14 });
    b.tube('breast', [[-0.7, 1.13 + up(-0.7), s * 0.085, 0.085, 0.07], [-0.61, 1.01 + up(-0.61), s * 0.08, 0.085, 0.07]], { k: 0.05 });
  }
  // Neck and head.
  const drop = -0.045 * nod, poll = [-1.13 - 0.01 * nod - 0.13 * reach, 1.93 + drop + up(-1.1) - 0.2 * reach], mid = [-0.93 - 0.05 * reach, 1.69 + drop * 0.5 + up(-0.93) - 0.09 * reach];
  b.tube('neck', [[-0.5, 1.25 + up(-0.5), 0, 0.3, 0.14], [-0.7 - 0.01 * reach, 1.46 + up(-0.7) - 0.02 * reach, 0, 0.215, 0.105], [mid[0], mid[1], 0, 0.155, 0.08], [poll[0] + 0.045, poll[1] - 0.075, 0, 0.115, 0.068], [poll[0] - 0.005, poll[1] - 0.02, 0, 0.085, 0.06]], { k: 0.06, steps: 12 });
  b.tube('crest', [[-0.5, 1.5 + up(-0.5), 0, 0.06, 0.04], [-0.72, 1.65 + up(-0.72) - 0.03 * reach + drop * 0.2, 0, 0.05, 0.034], [mid[0] + 0.09, mid[1] + 0.12, 0, 0.045, 0.03], [poll[0] + 0.06, poll[1] - 0.005, 0, 0.04, 0.03]], { k: 0.06 });
  const H = frame(poll, -(50 + 3 * nod - 14 * reach)), T = (name, st, o) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...o });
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
  legs(b, t, up, gait.legs);
  Object.assign(b, { poll, mid, up, H });
  if (gait.bare) return b; // another animal of this build, with hair of its own
  hair(b, t, poll, mid, up, drop - 0.03 * 5 * reach * 0.8, H, W);
  return b;
}

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
function hair(b, t, poll, mid, up, drop, H, W) {
  const r = seeded(11), N = 46;
  const top = (q) => { const P = [[poll[0] + 0.03, poll[1] + 0.05], [mid[0] + 0.12, mid[1] + 0.165], [-0.7, 1.725 + up(-0.7) + drop * 0.2], [-0.47, 1.6 + up(-0.47)]], x = q * 3, i = Math.min(2, Math.floor(x)), s = x - i, g = (k) => P[clamp(k, 0, 3)]; return [0, 1].map(j => { const [a, c, d, e] = [g(i - 1)[j], g(i)[j], g(i + 1)[j], g(i + 2)[j]]; return 0.5 * (2 * c + (d - a) * s + (2 * a - 5 * c + 4 * d - e) * s * s + (3 * c - a - 3 * d + e) * s ** 3); }); };
  for (let i = 0; i < N; i++) {
    const q = i / (N - 1), [x, y] = top(q), len = (0.17 + 0.12 * Math.sin(Math.PI * clamp(q * 1.05))) * (0.85 + 0.35 * r()), back = 0.03 + 0.05 * r(), sway = 0.018 * Math.sin(TAU * (2 * t - q * 0.7) + r() * 0.8), w = 0.6 + 0.4 * Math.sin(Math.PI * clamp(0.12 + q));
    b.lock('mane', [[x, y - 0.03, -0.035], [x + 0.006, y + 0.006, 0.008], [x + back * 0.35 + sway * 0.3 + W * len * 0.3, y - len * (0.35 - 0.3 * W), 0.08 + 0.03 * q + 0.01 * r()], [x + back * 0.8 + sway * 0.7 + W * len * 0.66, y - len * (0.72 - 0.55 * W) + W * sway, 0.105 + 0.05 * q + 0.012 * r()], [x + back + sway * 1.3 + W * len * 0.98, y - len * (1 - 0.72 * W) + W * sway * 2, 0.108 + 0.055 * q + 0.015 * r()]], 0.017 * w + 0.006 * r(), { flat: 0.45, n: 8, root: 0.8 });
  }
  for (let i = 0; i < 13; i++) { const z = (i - 6) * 0.006, sway = 0.006 * Math.sin(TAU * 2 * t + i), l = 0.13 + 0.09 * r(), wild = (r() - 0.5) * 0.02; b.lock('mane', [H(-0.035, 0.05, z * 0.5), H(0.0, 0.07, z), H(l * 0.5, 0.074, z * 1.5 + wild * 0.4), H(l, 0.062, z * 2 + sway + wild)], 0.0095, { n: 7, face: [-0.6, 0.7, 0.2] }); }
  // The tail hangs from the dock, lifts a little as the horse moves, and lags behind it.
  const M = 44;
  for (let i = 0; i < M; i++) {
    const a = r() * TAU, k = Math.sqrt(r()), dx = Math.cos(a) * k, dz = Math.sin(a) * k, long = 0.86 + 0.16 * r(), s1 = 0.05 * Math.sin(TAU * t - 0.6), s2 = 0.11 * Math.sin(TAU * t - 1.7), lag = 0.02 * Math.sin(2 * TAU * t - 1);
    b.lock('tail', [[0.84 + dx * 0.012, 1.44 + up(0.84), dz * 0.02], [0.93 + dx * 0.025 + lag, 1.43 + up(0.93) + 0.03 * W + dx * 0.012, dz * 0.03 + s1 * 0.2], [1.0 + dx * 0.05 + lag + 0.16 * W, 1.15 + 0.27 * W + up(1) * W, dz * 0.06 + s1], [1.005 + dx * 0.065 + 0.42 * W, 1.42 - long * 0.62 + W * (0.42 + 2.5 * lag), dz * 0.075 + s1 + s2 * 0.5], [0.99 + dx * 0.05 - lag + 0.7 * W, 1.42 - long + W * (0.6 - 4 * lag), dz * 0.045 + s2]], 0.017 + 0.007 * r(), { flat: 0.5, n: 11, face: [0.2, 0, 1], tip: 0.4 });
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
  if (/cannon|tendon|fetlock|pastern/.test(name)) return name.startsWith('LH') && /fetlock|pastern/.test(name) ? 'white' : ['coat', 0.1];
  if (/knee|hock|cord/.test(name)) return ['coat', 0.1];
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
export { views } from './views.mjs';
