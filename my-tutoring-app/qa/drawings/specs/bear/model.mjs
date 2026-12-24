/** A brown bear walking to the left, flat on its big paws. About life size, 1.15 m at the shoulder hump. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, legs } from '../../kit/legs.mjs';

const LEGS = {
  paw: true, stride: 0.62, pastern: 0.04, lift: 1.0, curl: 0.8, hoof: 1.6, down: 0.64, follow: 1.5,
  fore: { blade: [-0.4, 1.02], point: [-0.56, 0.76], elbow: [-0.42, 0.58], bones: [0.31, 0.19], toe: -0.47, wide: 0.22, z: 0.16, flesh: 1.3, bone: 1.6 },
  hind: { hip: [0.5, 0.8], bones: [0.27, 0.28, 0.19], toe: 0.5, wide: 0.2, z: 0.17, flesh: 1.2, bone: 1.6 },
};

export function build(t = 0) {
  const b = new Body(), dy = 0.012 * Math.cos(2 * TAU * (t + 0.1)), roll = 0.016 * Math.sin(TAU * t), Y = (l) => l.map(p => [p[0], p[1] + dy, p[2] + roll, ...p.slice(3)]);
  b.dy = dy;
  b.tube('trunk', Y([[-0.6, 0.8, 0, 0.22, 0.19], [-0.45, 0.82, 0, 0.31, 0.26], [-0.2, 0.8, 0, 0.32, 0.3], [0.1, 0.79, 0, 0.325, 0.32], [0.38, 0.83, 0, 0.325, 0.31], [0.6, 0.83, 0, 0.27, 0.25], [0.76, 0.8, 0, 0.14, 0.14]]), { k: 0.08, steps: 12 });
  b.tube('trunk', Y([[-0.62, 1.03, 0, 0.12, 0.11], [-0.4, 1.07, 0, 0.14, 0.13], [-0.16, 1.0, 0, 0.12, 0.12]]), { k: 0.14 }); // the hump of muscle over the shoulders
  const nod = Math.cos(2 * TAU * (t - 0.1)), o = [-0.98, 0.97 + dy - 0.014 * nod], H = frame(o, -(13 + 1.5 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.04, ...q });
  b.tube('neck', Y([[-0.5, 0.9, 0, 0.29, 0.22], [-0.72, 0.92, 0, 0.235, 0.19], [-0.92, 0.95, 0, 0.18, 0.165]]), { k: 0.1, steps: 10 });
  T('head', [[-0.04, 0.0, 0, 0.165, 0.17], [0.07, 0.015, 0, 0.17, 0.178], [0.17, -0.01, 0, 0.135, 0.145]], { steps: 7 });
  T('muzzle', [[0.18, -0.055, 0, 0.098, 0.094], [0.29, -0.068, 0, 0.082, 0.075], [0.385, -0.07, 0, 0.066, 0.062]], { k: 0.05, steps: 7 });
  T('muzzle', [[0.14, -0.13, 0, 0.055, 0.08], [0.34, -0.128, 0, 0.032, 0.045]], { k: 0.025 });
  T('nose', [[0.41, -0.026, 0, 0.032, 0.042], [0.445, -0.036, 0, 0.028, 0.036]], { k: 0.012 });
  for (const s of [1, -1]) {
    T('nostril', [[0.462, -0.036, s * 0.024, 0.009, 0.01]], { k: 0.004, cut: true });
    T('head', [[0.05, -0.05, s * 0.1, 0.1, 0.075]], { k: 0.06 }); // cheek
    T('lip', [[0.2, -0.12, s * 0.094, 0.0045, 0.016], [0.3, -0.116, s * 0.072, 0.0045, 0.016], [0.42, -0.102, s * 0.034, 0.0045, 0.016]], { k: 0.006, cut: true });
    b.eye('eye', b.outside(H(0.185, 0.042, s * 0.06), [-0.62, 0.12, s * 0.77], -0.012), 0.0215);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.078 * Math.sqrt(1 - clamp((q - 0.35) / 0.66) ** 2) * (0.8 + 0.2 * clamp(q * 3)) + 0.002; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.35 * c : c); return H(-0.02 + deep * 0.8 - x * w * 0.5, 0.11 + 0.135 * q, s * (0.115 + 0.035 * q + deep * 0.5 + x * w * 0.84)); }); }));
  }
  legs(b, t, (x) => dy + (x < 0 ? roll : -roll) * 0.6, LEGS);
  b.tube('tail', Y([[0.8, 0.93, 0, 0.05, 0.05], [0.88, 0.87, 0, 0.04, 0.04]]), { k: 0.05 });
  return b;
}

export const mats = { coat: { color: '#51351f', gloss: 0.16 }, dark: { color: '#171212', gloss: 0.6 }, claw: { color: '#8b7a63', gloss: 0.45 }, eye: { color: '#140b06', gloss: 0.96 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'nose') return 'dark';
  if (name === 'nostril' || name === 'lip') return ['dark', name === 'lip' ? 0.7 : 0.3];
  if (name.endsWith('claw')) return 'claw';
  const y = p[1] - body.dy, h = 1 + 0.13 * hair((p[0] + 0.6 * y) * 0.7, (y - 0.4 * p[0] + 0.5 * p[2]) * 0.7);
  if (name === 'ear') return up > 0.35 && u < 0.85 ? ['coat', 0.55] : ['coat', 1.1];
  if (name === 'muzzle') return ['coat', h * 1.55];
  // Pale tips on the hump and back; dark legs.
  return ['coat', h * (1 + 0.3 * ease(clamp((y - 0.95) / 0.2)) - 0.5 * ease(clamp((0.62 - y) / 0.35)))];
}
export const creature = { view: { from: [-5.2, 1.9, 7.8], to: [-0.06, 0.66, 0], fov: 17, size: 1000 }, motion: { seconds: 1.35, frames: 22 }, still: 0.36, step: 0.05, fill: 0.22, build, mats, paint, base: 'coat', cell: 0.0098 };
export { views } from './views.mjs';
