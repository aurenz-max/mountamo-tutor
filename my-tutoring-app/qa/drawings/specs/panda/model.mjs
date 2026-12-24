/** A giant panda walking to the left. Drawn at about one and a half times life size. */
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
  b.tube('trunk', Y([[-0.6, 0.8, 0, 0.22, 0.19], [-0.45, 0.82, 0, 0.31, 0.26], [-0.2, 0.82, 0, 0.345, 0.325], [0.1, 0.81, 0, 0.36, 0.35], [0.38, 0.83, 0, 0.345, 0.33], [0.6, 0.83, 0, 0.27, 0.25], [0.76, 0.8, 0, 0.14, 0.14]]), { k: 0.08, steps: 12 });
  const nod = Math.cos(2 * TAU * (t - 0.1)), o = [-0.98, 0.97 + dy - 0.014 * nod], H = frame(o, -(13 + 1.5 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.04, ...q });
  b.tube('neck', Y([[-0.5, 0.9, 0, 0.29, 0.22], [-0.72, 0.92, 0, 0.235, 0.19], [-0.92, 0.95, 0, 0.18, 0.165]]), { k: 0.1, steps: 10 });
  T('head', [[-0.05, 0.01, 0, 0.19, 0.2], [0.06, 0.02, 0, 0.198, 0.212], [0.17, -0.005, 0, 0.155, 0.17]], { steps: 7 });
  T('muzzle', [[0.18, -0.055, 0, 0.105, 0.105], [0.27, -0.066, 0, 0.088, 0.086], [0.33, -0.068, 0, 0.07, 0.07]], { k: 0.05, steps: 7 });
  T('muzzle', [[0.12, -0.135, 0, 0.06, 0.095], [0.29, -0.132, 0, 0.034, 0.05]], { k: 0.025 });
  T('nose', [[0.365, -0.026, 0, 0.03, 0.044], [0.395, -0.036, 0, 0.024, 0.036]], { k: 0.012 });
  for (const s of [1, -1]) {
    T('nostril', [[0.41, -0.034, s * 0.022, 0.009, 0.01]], { k: 0.004, cut: true });
    T('head', [[0.03, -0.055, s * 0.125, 0.13, 0.095]], { k: 0.06 }); // cheek
    T('lip', [[0.2, -0.125, s * 0.1, 0.0045, 0.016], [0.28, -0.118, s * 0.08, 0.0045, 0.016], [0.375, -0.1, s * 0.034, 0.0045, 0.016]], { k: 0.006, cut: true });
    b.eye('eye', b.outside(H(0.19, 0.04, s * 0.075), [-0.62, 0.12, s * 0.77], -0.012), 0.0215);
    b.loft('ear', Array.from({ length: 12 }, (_, i) => { const q = i / 11, w = 0.092 * Math.sqrt(1 - clamp((q - 0.35) / 0.66) ** 2) * (0.8 + 0.2 * clamp(q * 3)) + 0.002; return Array.from({ length: 18 }, (_, j) => { const a = (j / 18) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.45 * (c > 0 ? -0.35 * c : c); return H(-0.02 + deep * 0.8 - x * w * 0.5, 0.125 + 0.15 * q, s * (0.14 + 0.035 * q + deep * 0.5 + x * w * 0.84)); }); }));
  }
  legs(b, t, (x) => dy + (x < 0 ? roll : -roll) * 0.6, LEGS);
  b.tube('tail', Y([[0.8, 0.93, 0, 0.05, 0.05], [0.88, 0.87, 0, 0.04, 0.04]]), { k: 0.05 });
  return b;
}

export const mats = { white: { color: '#c9c4b8', gloss: 0.14 }, black: { color: '#221f20', gloss: 0.18 }, dark: { color: '#141112', gloss: 0.65 }, claw: { color: '#6b6258', gloss: 0.45 }, eye: { color: '#0c0808', gloss: 0.98 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'nose') return 'dark';
  if (name === 'nostril' || name === 'lip') return ['dark', name === 'lip' ? 0.8 : 0.3];
  if (name.endsWith('claw')) return 'claw';
  const [x, , z] = p, y = p[1] - body.dy, h = 1 + 0.1 * hair((x + 0.5 * y) * 0.8, (y - 0.4 * x + 0.5 * z) * 0.8), fray = 0.012 * Math.sin(y * 70 + 3 * Math.sin(x * 40)) + 0.01 * Math.sin(y * 31 + z * 40);
  if (name === 'ear') return ['black', up > 0.35 && u < 0.85 ? 0.7 : 1.1];
  if (name === 'head' || name === 'muzzle') { // the dark patches slope down from each eye
    const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - z) < Math.abs(a.at[2] - z) ? c : a)), dx = x - e.at[0] - 0.018, dy = p[1] - e.at[1] + 0.02, a = 0.75, m = dx * Math.cos(a) - dy * Math.sin(a), n = dx * Math.sin(a) + dy * Math.cos(a);
    return Math.hypot(m / 0.066, n / 0.044) < 1 + fray * 5 ? ['black', h] : ['white', h];
  }
  if (/hoof|paw|foreleg|knee|cannon|tendon|fetlock|pastern|gaskin|hock|cord|shoulder|arm|triceps/.test(name)) return ['black', 1.15 * h];
  if (/thigh|ham/.test(name)) return y < 0.62 + fray + 0.25 * (x - 0.5) ? ['black', 1.15 * h] : ['white', h];
  const band = x + 0.1 * (y - 0.9); // a black band runs over the shoulders and joins the front legs
  return band > -0.6 + fray && band < -0.3 + fray + 0.14 * clamp((0.8 - y) / 0.3) ? ['black', 1.15 * h] : ['white', h * (1 - 0.1 * clamp((0.7 - y) / 0.2))];
}
export const creature = { view: { from: [-5.2, 1.9, 7.8], to: [-0.05, 0.64, 0], fov: 16.6, size: 1000 }, motion: { seconds: 1.5, frames: 22 }, still: 0.36, step: 0.05, fill: 0.22, build, mats, paint, base: 'white', cell: 0.0098 };
export { views } from './views.mjs';
