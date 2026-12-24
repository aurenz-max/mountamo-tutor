/** A black and white dairy cow (Holstein), 1.45 m at the withers, walking to the left. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, legs, mix } from '../../kit/legs.mjs';

const LEGS = {
  stride: 0.72, pastern: 0.095, lift: 0.85, curl: 0.9, cloven: true, hoof: 1.05, down: 0.65,
  fore: { blade: [-0.44, 1.26], point: [-0.7, 0.98], elbow: [-0.5, 0.77], bones: [0.37, 0.27], toe: -0.58, wide: 0.19, z: 0.13 },
  hind: { hip: [0.6, 1.08], bones: [0.33, 0.36, 0.31], toe: 0.64, wide: 0.19, z: 0.15 },
};
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.06)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]);
  b.dy = dy;
  b.tube('trunk', Y([[-0.78, 1.02, 0, 0.13, 0.1], [-0.69, 1.03, 0, 0.25, 0.165], [-0.5, 1.04, 0, 0.35, 0.225], [-0.25, 1.03, 0, 0.38, 0.285], [0.05, 1.015, 0, 0.395, 0.34], [0.3, 1.035, 0, 0.375, 0.335], [0.52, 1.085, 0, 0.325, 0.27], [0.72, 1.14, 0, 0.265, 0.215], [0.85, 1.19, 0, 0.18, 0.14], [0.91, 1.22, 0, 0.09, 0.08]]), { k: 0.05, steps: 12 });
  b.tube('trunk', Y([[-0.58, 1.33, 0, 0.09, 0.06], [-0.35, 1.375, 0, 0.055, 0.05], [0.1, 1.375, 0, 0.045, 0.05], [0.5, 1.385, 0, 0.045, 0.05], [0.84, 1.36, 0, 0.045, 0.045]]), { k: 0.07, steps: 8 });
  for (const s of [1, -1]) {
    b.tube('trunk', Y([[0.4, 1.31, s * 0.2, 0.055, 0.06], [0.5, 1.325, s * 0.2, 0.05, 0.055], [0.64, 1.31, s * 0.15, 0.05, 0.05]]), { k: 0.08 }); // the hip bones show in a dairy cow
    b.tube('trunk', Y([[0.86, 1.27, s * 0.09, 0.055, 0.05]]), { k: 0.06 });
    for (const [x, z] of [[0.36, 0.07], [0.5, 0.065]]) b.tube('udder', Y([[x, 0.6, s * z, 0.022, 0.022], [x - 0.004, 0.535, s * z, 0.015, 0.015]]), { k: 0.02 });
  }
  b.tube('udder', Y([[0.28, 0.72, 0, 0.09, 0.11], [0.44, 0.7, 0, 0.13, 0.145], [0.6, 0.76, 0, 0.11, 0.12]]), { k: 0.05 });
  const drop = -0.03 * nod, poll = [-1.13 - 0.008 * nod, 1.41 + drop + dy];
  b.tube('neck', [[-0.56, 1.1 + dy, 0, 0.29, 0.14], [-0.76, 1.19 + dy, 0, 0.215, 0.11], [-0.94, 1.29 + dy + drop * 0.5, 0, 0.155, 0.09], [poll[0] + 0.03, poll[1] - 0.06, 0, 0.11, 0.085]], { k: 0.06, steps: 12 });
  b.tube('neck', [[-0.66, 0.78 + dy, 0, 0.05, 0.03], [-0.8, 0.94 + dy, 0, 0.05, 0.018], [-0.96, 1.12 + dy + drop * 0.5, 0, 0.045, 0.02]], { k: 0.06 }); // dewlap
  const H = frame(poll, -(47 + 3 * nod)), T = (name, st, o) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...o });
  T('head', [[-0.01, -0.03, 0, 0.08, 0.095], [0.09, -0.05, 0, 0.112, 0.1], [0.19, -0.055, 0, 0.1, 0.083], [0.3, -0.05, 0, 0.08, 0.066], [0.4, -0.05, 0, 0.074, 0.068], [0.45, -0.052, 0, 0.066, 0.066]], { steps: 7 });
  T('nose', [[0.43, -0.035, 0, 0.055, 0.074], [0.485, -0.055, 0, 0.05, 0.066]], { k: 0.025 });
  T('nose', [[0.41, -0.105, 0, 0.028, 0.05], [0.465, -0.108, 0, 0.026, 0.04]], { k: 0.02 });
  for (const s of [1, -1]) {
    T('head', [[0.1, -0.11, s * 0.05, 0.07, 0.032], [0.17, -0.1, s * 0.048, 0.06, 0.028]], { k: 0.03 });
    T('nostril', [[0.475, -0.02, s * 0.052, 0.014, 0.022], [0.505, -0.034, s * 0.045, 0.016, 0.02]], { k: 0.008, cut: true });
    T('head', [[0.1, 0.018, s * 0.08, 0.012, 0.012], [0.135, 0.03, s * 0.082, 0.012, 0.014], [0.17, 0.014, s * 0.076, 0.01, 0.01]], { k: 0.014 });
    b.eye('eye', H(0.138, 0.004, s * 0.0755), 0.0245);
    const flap = 0.03 * Math.sin(TAU * (t + (s > 0 ? 0 : 0.3)));
    b.loft('ear', Array.from({ length: 10 }, (_, i) => { const q = i / 9, w = 0.055 * Math.sin(Math.PI * (0.13 + 0.85 * q)) ** 0.8 + 0.003; return Array.from({ length: 14 }, (_, j) => { const a = (j / 14) * TAU, c = Math.cos(a); return H(0.015 - 0.03 * q + w * Math.sin(a) * 0.95, 0.005 - 0.035 * q * q + flap * q + w * 0.45 * (c > 0 ? -0.2 * c : c), s * (0.075 + 0.19 * q)); }); }));
  }
  T('mouth', [[0.36, -0.092, 0.06, 0.004, 0.015], [0.47, -0.092, 0.045, 0.004, 0.03]], { k: 0.006, cut: true });
  T('tuft', [[-0.045, 0.02, 0, 0.04, 0.05], [0.0, 0.045, 0, 0.03, 0.045]], { k: 0.03 });
  legs(b, t, dy, LEGS);
  const s1 = 0.06 * Math.sin(TAU * t - 0.6), s2 = 0.12 * Math.sin(TAU * t - 1.6), tail = [[0.87, 1.37 + dy, 0, 0.034, 0.034], [0.95, 1.33 + dy, s1 * 0.1, 0.03, 0.03], [0.985, 1.12, s1 * 0.6, 0.021, 0.021], [0.98, 0.85, s1 + s2 * 0.3, 0.017, 0.017], [0.97, 0.66, s1 + s2 * 0.7, 0.018, 0.018]], r = seeded(5);
  b.tube('tail', tail, { k: 0.02, steps: 8 });
  for (let i = 0; i < 18; i++) { const a = r() * TAU, k = 0.035 * Math.sqrt(r()); b.lock('switch', [[0.972, 0.7, s1 + s2 * 0.65], [0.97 + k * Math.cos(a), 0.56, s1 + s2 * 0.85 + k * Math.sin(a)], [0.965 + k * 0.7 * Math.cos(a), 0.36 + 0.06 * r(), s1 + s2 * 1.2 + k * 0.7 * Math.sin(a)]], 0.016, { n: 7 }); }
  return b;
}

export const mats = {
  white: { color: '#d2cdc3', gloss: 0.2 }, black: { color: '#1a191d', gloss: 0.42 }, pink: { color: '#b57a70', gloss: 0.3 }, nose: { color: '#5e4a4a', gloss: 0.55 }, hoof: { color: '#3b332d', gloss: 0.4 }, eye: { color: '#0e0908', gloss: 0.94 },
};
/** Big soft-edged patches, different on each side. They are fixed to the body, so they do not slide as it bobs. */
const patch = (x, y, side) => { const s = side > 0 ? 0 : 2.1; return Math.sin(4.3 * x + 0.9 + s) * 0.9 + Math.sin(5.2 * y - 2.2 * x + 1.1 + s) * 0.75 + 0.3 * Math.sin(9.5 * x + 7 * y + s) + 0.1 * Math.sin(24 * x - 19 * y) > 0.12; };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'udder') return 'pink';
  if (name === 'nose' || name === 'mouth') return ['nose', name === 'mouth' ? 0.4 : 1];
  if (name === 'nostril') return ['nose', 0.15];
  if (name.endsWith('hoof')) return ['hoof', 0.8 + 0.3 * u];
  if (/head|tuft/.test(name)) return name === 'head' && u < 0.75 && Math.abs(p[2]) < 0.03 + 0.012 * Math.sin(p[1] * 40) ? 'white' : 'black';
  if (name === 'ear') return 'black';
  if (name === 'switch') return 'white';
  if (/foreleg|knee|gaskin|hock|cord|cannon|tendon|fetlock|pastern/.test(name)) return ['white', 1 - 0.25 * clamp(1 - p[1] / 0.35)];
  if (name === 'tail') return u < 0.55 ? 'black' : 'white';
  return patch(p[0], p[1] - (body.dy ?? 0), p[2]) ? 'black' : 'white';
}
export const creature = { view: { from: [-4.6, 2.2, 9.2], to: [-0.1, 0.8, 0], fov: 16.5, size: 1000 }, motion: { seconds: 1.4, frames: 24 }, still: 0.36, step: 0.042, build, mats, paint, base: 'white', cell: 0.01 };
export { views } from './views.mjs';
