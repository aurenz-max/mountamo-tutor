/** A pond turtle walking slowly to the left. One unit is about 14 cm. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

const RX = 0.62, RZ = 0.49, X0 = 0.04;
export function build(t = 0) {
  const b = new Body(), dy = 0.008 * Math.cos(2 * TAU * t), sway = 0.02 * Math.sin(TAU * t);
  b.dy = dy;
  // The shell: a low dome with a rim that turns out a little at the back.
  b.loft('shell', [[0.88, -0.06], [0.99, -0.035], [1.02, -0.005], ...Array.from({ length: 24 }, (_, i) => { const r = Math.cos((i / 23) * (Math.PI / 2)); return [r * (1 + 0.02 * r ** 12), 0.33 * (1 - r ** 2.7) ** 0.92 + 0.012]; })].map(([r, h]) => Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * TAU, c = Math.cos(a), back = clamp(c); return [X0 + RX * c * r, 0.3 + dy + h - 0.03 * back * r ** 6 + 0.015 * Math.max(0, -c) * r ** 6, RZ * Math.sin(a) * r * (1 - 0.06 * c)]; })));
  b.tube('plate', [[-0.48, 0.24 + dy, 0, 0.05, 0.27], [-0.1, 0.21 + dy, 0, 0.075, 0.36], [0.3, 0.22 + dy, 0, 0.065, 0.35], [0.55, 0.25 + dy, 0, 0.04, 0.22]], { k: 0.02, steps: 8 });
  const out = 0.02 * Math.sin(TAU * t), nod = 0.01 * Math.cos(TAU * t), hx = -0.88 - out, hy = 0.42 + nod;
  b.tube('neck', [[-0.45, 0.28 + dy, 0, 0.1, 0.12], [-0.64, 0.32 + dy, sway * 0.4, 0.09, 0.095], [hx + 0.06, hy - 0.02, sway, 0.082, 0.085]], { k: 0.05, steps: 9 });
  const H = frame([hx, hy, sway], -4), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...q });
  T('head', [[-0.02, 0, 0, 0.094, 0.1], [0.07, 0.004, 0, 0.09, 0.094], [0.145, -0.012, 0, 0.062, 0.062], [0.178, -0.02, 0, 0.04, 0.042]], { steps: 7 });
  for (const s of [1, -1]) {
    T('mouth', [[0.06, -0.044, s * 0.088, 0.0035, 0.014], [0.13, -0.042, s * 0.066, 0.0035, 0.014], [0.205, -0.03, s * 0.015, 0.0035, 0.014]], { k: 0.005, cut: true });
    T('mouth', [[0.215, 0.004, s * 0.014, 0.005, 0.005]], { k: 0.003, cut: true });
    b.eye('eye', b.outside(H(0.088, 0.03, s * 0.05), [-0.4, 0.15, s * 0.9], -0.01), 0.0245);
  }
  // Legs reach out from under the shell and move in diagonal pairs.
  for (const s of [1, -1]) for (const front of [true, false]) {
    const q = (((t + (front === (s > 0) ? 0 : 0.5)) % 1) + 1) % 1, air = q > 0.6, k = air ? (q - 0.6) / 0.4 : q / 0.6, sw = air ? mix(0.1, -0.1, ease(k)) : mix(-0.1, 0.1, k), up = air ? 0.06 * Math.sin(Math.PI * k) : 0;
    const hip = [front ? -0.36 : 0.42, 0.24 + dy, s * 0.27], foot = [(front ? -0.54 : 0.56) + sw, 0.04 + up, s * (front ? 0.52 : 0.49)], knee = [mix(hip[0], foot[0], 0.55) + (front ? -0.03 : 0.02), 0.19 + up * 0.7, s * 0.47];
    b.tube('leg', [[...hip, 0.095, 0.095], [...knee, 0.078, 0.075], [foot[0] + (front ? 0.01 : 0), foot[1] + 0.02, foot[2], 0.058, 0.06]], { k: 0.03, steps: 6 });
    b.tube('leg', [[foot[0] + 0.02, foot[1], foot[2], 0.04, 0.062], [foot[0] - 0.05, foot[1] - 0.012, foot[2] + s * 0.012, 0.026, 0.06]], { k: 0.03 });
    for (let i = 0; i < 4; i++) { const z = foot[2] + s * 0.012 + (i - 1.5) * 0.03; b.lock('claw', [[foot[0] - 0.06, foot[1] - 0.008, z], [foot[0] - 0.095, foot[1] - 0.012, z], [foot[0] - 0.125, foot[1] - 0.03, z]], 0.0085, { flat: 1, n: 6, root: 1, tip: 0.15 }); }
  }
  b.tube('tail', [[0.55, 0.25 + dy, 0, 0.05, 0.05], [0.7, 0.2 + dy, -sway, 0.03, 0.03], [0.82, 0.16 + dy, -sway * 2, 0.008, 0.008]], { k: 0.03, steps: 6 });
  return b;
}

// The plates of the shell: five down the middle, four on each side, and a ring of small ones at the rim.
const MID = [-0.74, -0.4, -0.02, 0.37, 0.72].map((x) => [x, 0]), SIDE = [[-0.58, 0.52], [-0.2, 0.6], [0.2, 0.6], [0.56, 0.5]];
export const mats = { shell: { color: '#4f4a28', gloss: 0.5 }, seam: { color: '#1f1d12', gloss: 0.4 }, skin: { color: '#4c5a2e', gloss: 0.32 }, stripe: { color: '#a8a03e', gloss: 0.35 }, plate: { color: '#a08a45', gloss: 0.4 }, claw: { color: '#2b2720', gloss: 0.5 }, eye: { color: '#100d08', gloss: 0.96 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'claw' || name === 'plate') return name;
  if (name === 'mouth') return ['seam', 0.6];
  if (name === 'shell') {
    const x = (p[0] - X0) / RX, z = Math.abs(p[2]) / RZ, r = Math.hypot(x, z), turn = (Math.atan2(z, x) / Math.PI) * 12;
    if (r > 0.89) { const f = Math.abs(turn - Math.round(turn)); return f < 0.045 || r < 0.91 ? 'seam' : ['shell', 1.0 + 0.9 * ease(clamp((0.3 - Math.abs(f - 0.5) * 1.1) / 0.2)) * clamp((r - 0.91) / 0.04)]; }
    const d = [...MID, ...SIDE].map(([a, c]) => Math.hypot(x - a, (z - c) * (c ? 0.95 : 1.15))).sort((a, c) => a - c), edge = d[1] - d[0];
    if (edge < 0.022) return 'seam';
    return ['shell', (0.78 + 0.65 * ease(clamp(edge / 0.3))) * (1 + 0.07 * Math.sin(edge * 95))]; // growth rings
  }
  const y = p[1], z = Math.abs(p[2]), scale = 1 + 0.1 * Math.sin(p[0] * 95 + 2 * Math.sin(y * 60)) * Math.sin((y + p[2] * 0.6) * 95);
  if (name === 'head' || name === 'neck') { const v = up * 5.2 + 0.4 * Math.sin(u * 5); return z > 0.03 && Math.sin(v * 2.1) > 0.72 ? 'stripe' : ['skin', scale]; }
  return Math.sin(side * 6 + up * 2.5) > 0.86 && name === 'leg' ? ['stripe', 0.8] : ['skin', scale];
}
export const creature = { view: { from: [-4.6, 2.5, 6.2], to: [-0.08, 0.3, 0], fov: 14, size: 1000 }, motion: { seconds: 2.0, frames: 18 }, still: 0.2, step: 0.05, fill: 0.24, build, mats, paint, base: 'shell', cell: 0.0082 };
export { views } from './views.mjs';
