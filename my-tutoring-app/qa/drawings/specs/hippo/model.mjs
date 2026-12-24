/** A hippopotamus walking to the left. About life size, 1.4 m at the shoulder. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, mix, step } from '../../kit/legs.mjs';

const WALK = { down: 0.68, stride: 0.44, lift: 0.75, curl: 0.45 }, ORDER = { LH: 0, LF: 0.2, RH: 0.5, RF: 0.7 };
/** A short thick leg with four blunt toes. */
function stub(b, n, t, side, dy) {
  const fore = n[1] === 'F', s = step(t, fore, WALK), z = side * (fore ? 0.23 : 0.22), hip = fore ? [-0.5 + s.x * 0.2, 0.62 + dy] : [0.6 + s.x * 0.15, 0.64 + dy], x = (fore ? -0.5 : 0.62) + s.x, a = (-s.tilt * 0.75 * Math.PI) / 180, F = frame([x - 0.1, s.y + 0.002, z], (a * 180) / Math.PI), foot = (f, u, w) => F(f - 0.1, u, w);
  const ankle = foot(-0.01, 0.13, 0), knee = joint(hip, ankle, 0.27, 0.255, fore ? -1 : -1);
  b.tube(`${n} leg`, [[hip[0], hip[1] + 0.05, side * 0.24, 0.24, 0.13], [mix(hip[0], knee[0], 0.6), mix(hip[1], knee[1], 0.6), z, 0.18, 0.135], [knee[0], knee[1], z, 0.125, 0.115]], { k: 0.09, steps: 7 });
  b.tube(`${n} leg`, [[knee[0], knee[1], z, 0.12, 0.112], [mix(knee[0], ankle[0], 0.6), mix(knee[1], ankle[1], 0.6), z, 0.1, 0.098], [ankle[0], ankle[1], z, 0.1, 0.1]], { k: 0.05, steps: 6 });
  b.tube(`${n} leg`, [[...foot(-0.045, 0.06, 0), 0.058, 0.09], [...foot(0.035, 0.05, 0), 0.05, 0.1]], { k: 0.04 });
  for (const q of [-1.5, -0.5, 0.5, 1.5]) { const f = 0.095 - 0.022 * q * q, w = q * 0.052; b.tube(`${n} leg`, [[...foot(f - 0.045, 0.045, w * 0.9), 0.042, 0.03], [...foot(f, 0.036, w), 0.034, 0.028]], { k: 0.014 }); b.tube(`${n} nail`, [[...foot(f + 0.024, 0.026, w), 0.022, 0.022]], { k: 0.006 }); }
}
export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.1)), roll = 0.014 * Math.sin(TAU * t), Y = (l) => l.map((p) => [p[0], p[1] + dy, p[2] + roll, ...p.slice(3)]);
  b.tube('body', Y([[-0.72, 0.86, 0, 0.27, 0.23], [-0.52, 0.84, 0, 0.38, 0.33], [-0.2, 0.8, 0, 0.42, 0.42], [0.15, 0.79, 0, 0.435, 0.45], [0.48, 0.83, 0, 0.42, 0.41], [0.74, 0.86, 0, 0.33, 0.3], [0.89, 0.86, 0, 0.17, 0.16]]), { k: 0.08, steps: 12 });
  b.tube('body', Y([[-0.6, 0.9, 0, 0.34, 0.28], [-0.82, 0.92, 0, 0.275, 0.23], [-0.98, 0.93, 0, 0.22, 0.2]]), { k: 0.1, steps: 7 });
  const H = frame([-1.02, 0.97 + dy - 0.014 * nod, roll], -(24 + 2 * nod)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.05, ...q });
  T('head', [[-0.02, 0.0, 0, 0.2, 0.19], [0.1, 0.01, 0, 0.195, 0.19], [0.24, -0.02, 0, 0.155, 0.15], [0.38, -0.03, 0, 0.15, 0.17], [0.5, -0.045, 0, 0.15, 0.2], [0.57, -0.06, 0, 0.105, 0.17]], { steps: 7 });
  T('head', [[0.08, -0.15, 0, 0.1, 0.14], [0.3, -0.175, 0, 0.085, 0.14], [0.47, -0.185, 0, 0.075, 0.155]], { k: 0.04 }); // the lower jaw
  for (const s of [1, -1]) {
    T('head', [[0.46, 0.0, s * 0.12, 0.115, 0.085], [0.52, -0.08, s * 0.13, 0.11, 0.085]], { k: 0.05 }); // swollen lips over the tusks
    T('head', [[0.525, 0.075, s * 0.075, 0.042, 0.04]], { k: 0.035 }); T('dark', [[0.56, 0.108, s * 0.078, 0.013, 0.024], [0.53, 0.09, s * 0.078, 0.013, 0.02]], { k: 0.008, cut: true });
    T('dark', [[0.12, -0.115, s * 0.172, 0.006, 0.02], [0.28, -0.1, s * 0.168, 0.006, 0.03], [0.42, -0.14, s * 0.215, 0.006, 0.03], [0.56, -0.15, s * 0.17, 0.006, 0.03], [0.64, -0.135, s * 0.05, 0.006, 0.03]], { k: 0.01, cut: true, steps: 7 });
    T('head', [[0.12, 0.15, s * 0.115, 0.055, 0.045]], { k: 0.045 }); // eyes stand up on top of the head
    b.eye('eye', b.outside(H(0.135, 0.17, s * 0.13), [-0.25, 0.1, s * 0.96], -0.01), 0.0235);
    T('lid', [[0.105, 0.178, s * 0.155, 0.01, 0.012], [0.135, 0.2, s * 0.155, 0.011, 0.016], [0.165, 0.185, s * 0.148, 0.009, 0.012]], { k: 0.014 });
    const flick = 0.03 * Math.sin(TAU * 2 * t + s);
    b.loft('ear', Array.from({ length: 10 }, (_, i) => { const q = i / 9, w = 0.047 * Math.sqrt(1 - clamp((q - 0.35) / 0.66) ** 2) * (0.75 + 0.25 * clamp(q * 3)) + 0.002; return Array.from({ length: 16 }, (_, j) => { const a = (j / 16) * TAU, x = Math.sin(a), c = Math.cos(a), deep = w * 0.5 * (c > 0 ? -0.35 * c : c); return H(-0.03 + deep * 0.8 - x * w * 0.6 + flick * q, 0.17 + 0.095 * q, s * (0.11 + 0.04 * q + deep * 0.6 + x * w * 0.75)); }); }));
    for (let i = 0; i < 9; i++) { const c = b.outside(H(0.5 + 0.03 * (i % 3), -0.02 - 0.035 * Math.floor(i / 3), s * 0.18), [-0.5, 0, s * 0.85], -0.002); b.lock('hair', [c, [c[0] - 0.015, c[1] - 0.004, c[2] + s * 0.016], [c[0] - 0.024, c[1] - 0.014, c[2] + s * 0.028]], 0.0026, { flat: 1, n: 4, root: 1, tip: 0.3 }); }
  }
  for (const [n, at] of Object.entries(ORDER)) stub(b, n, t - at, n[0] === 'L' ? 1 : -1, dy);
  const w = 0.04 * Math.sin(TAU * t);
  b.tube('body', [[0.93, 0.98 + dy, 0, 0.05, 0.05], [1.0, 0.85 + dy, w * 0.5, 0.034, 0.028], [1.01, 0.7 + dy, w, 0.022, 0.014]], { k: 0.05, steps: 5 });
  return b;
}

export const mats = { skin: { color: '#6b5a5c', gloss: 0.46 }, dark: { color: '#1b1516', gloss: 0.4 }, nail: { color: '#4b4040', gloss: 0.4 }, eye: { color: '#120b09', gloss: 0.97 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'dark') return ['dark', 0.8];
  if (name === 'hair') return ['skin', 0.3]; // of the skin, so that no line runs round each whisker
  if (name.endsWith('nail')) return 'nail';
  const [x, y, z] = p, crease = 1 + 0.06 * Math.sin(x * 45 + 3 * Math.sin(y * 11)) * Math.sin(y * 9 + 1) + 0.05 * Math.sin(x * 120 + 2 * Math.sin(y * 50)) * Math.sin(y * 130 + z * 60);
  const folds = x < -0.7 && x > -1.06 ? 1 - 0.18 * Math.max(0, Math.sin((x + 0.3 * y) * 62)) ** 4 : 1, pink = name === 'ear' ? 0.6 : ease(clamp((0.62 - y) / 0.22)) * (/leg/.test(name) ? 0.15 : 0.55);
  return ['skin', crease * folds * (1 + 0.45 * pink)];
}
export const creature = { view: { from: [-5.6, 2.0, 7.6], to: [-0.18, 0.62, 0], fov: 18.2, size: 1000 }, motion: { seconds: 1.5, frames: 22 }, still: 0.36, step: 0.05, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.0104 };
export { views } from './views.mjs';
