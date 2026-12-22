/** A grown bald eagle, 2.1 m across the wings, flapping. It flies to the left. Slowed to about a third of real speed. */
import { Body } from '../../kit/flesh.mjs';
import { add, cross, unit } from '../../kit/solids.mjs';

const TAU = 2 * Math.PI, R = Math.PI / 180, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix = (a, b, t) => a + (b - a) * t, lerp = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const ease = (t) => t * t * (3 - 2 * t);

/** One feather: a long blade with a shaft, from `root` along `d`. `n` is its upper face, `bend` lifts its tip. */
function feather(b, name, root, d, n, len, wide, { bend = 0, narrow = 0, rows = 14 } = {}) {
  const s = unit(cross(n, d)), pts = [];
  for (let i = 0; i < rows; i++) {
    const t = 1 - (1 - i / (rows - 1)) ** 1.9, w = wide * (0.55 + 0.45 * ease(clamp(t * 3))) * (1 - narrow * ease(clamp((t - 0.35) / 0.4))) * Math.sqrt(1 - clamp((t - 0.8) / 0.202) ** 2), c = add(add(root, d, t * len), n, bend * len * t * t);
    pts.push([-1, -0.5, 0, 0.5, 1].map(v => add(add(c, s, v * w), n, -0.1 * wide * v * v)));
  }
  b.sheet(name, pts);
}

function wing(b, t, side, dy) {
  const beat = Math.cos(TAU * t), push = Math.sin(TAU * t), fold = Math.max(0, -push) ** 1.2; // push > 0 on the way down
  const e1 = 12 + 40 * beat, e2 = e1 - 4 + 9 * push - 6 * fold, e3 = e1 - 8 + 24 * push - 10 * fold, a1 = 10 + 13 * fold - 6 * Math.max(0, push), a2 = -20 - 9 * fold, a3 = 6 + 22 * fold;
  const dir = (a, e) => [Math.sin(a * R), Math.cos(a * R) * Math.sin(e * R), Math.cos(a * R) * Math.cos(e * R) * side];
  const S = [-0.13, 0.065 + dy, side * 0.07], d1 = dir(a1, e1), E = add(S, d1, 0.25), d2 = dir(a2, e2), W = add(E, d2, 0.3), d3 = dir(a3, e3), H = add(W, d3, 0.17);
  const pitch = (-7 * push + 5) * R, up = (d) => { const q = unit([-Math.sin(pitch), Math.cos(pitch), 0]); return unit(add(q, d, -(q[0] * d[0] + q[1] * d[1]))); };
  const n1 = up(d1), n2 = up(d2), n3 = up(d3), back = (d, n) => { const c = unit(cross(d, n)); return c[0] > 0 ? c : c.map(v => -v); };
  const c1 = back(d1, n1), c2 = back(d2, n2), c3 = back(d3, n3), lift = 0.1 * push;
  b.tube('arm', [[...S, 0.052, 0.034], [...E, 0.038, 0.02]], { k: 0.05, axis: n1 });
  b.tube('arm', [[...E, 0.038, 0.02], [...lerp(E, W, 0.5), 0.031, 0.0165], [...W, 0.025, 0.014]], { k: 0.03, axis: n2 });
  b.tube('arm', [[...W, 0.025, 0.014], [...H, 0.009, 0.006]], { k: 0.02, axis: n3 });
  const over = (n, k) => n.map(v => v * k);
  // Flight feathers: ten long ones on the hand that spread like fingers, then the broad ones along the arm.
  for (let i = 0; i < 10; i++) {
    const q = i / 9, o = add(W, d3, 0.17 * (0.15 + 0.85 * q)), a = mix(104, 12 + 14 * fold, q ** 0.85) * R, d = unit(add(d3.map(v => v * Math.cos(a)), c3, Math.sin(a)));
    feather(b, 'primary', add(o, n3, -0.004 * i), d, n3, mix(0.34, 0.47, Math.sin(q * 2.4)) - 0.05 * q ** 4, 0.034, { bend: lift * (0.5 + q) + 0.03, narrow: 0.45 * clamp(q * 1.6) });
  }
  for (let i = 0; i < 13; i++) {
    const q = i / 12, o = add(E, d2, 0.3 * q), d = unit(add(lerp(c2, c3, 0.5 * clamp(q * 3 - 2)), d2, mix(-0.06, 0.12, q)));
    feather(b, 'secondary', add(add(o, c2, 0.01), n2, 0.003 * (i % 2) - 0.002), d, n2, mix(0.3, 0.33, q), 0.026, { bend: lift * 0.5 - 0.05 });
  }
  for (let i = 0; i < 9; i++) {
    const q = i / 8, o = add(S, d1, 0.25 * mix(0.1, 1, q)), d = unit(add(c1, d2, mix(-0.1, -0.02, q)));
    feather(b, 'secondary', add(o, n1, 0.003 * (i % 2)), d, n1, mix(0.24, 0.3, q), 0.028, { bend: -0.06 });
  }
  // Rows of short feathers cover their roots, above and below.
  for (const [row, len, at, high] of [[0, 0.15, 0.03, 0.011], [1, 0.11, 0.004, 0.0165], [2, 0.075, -0.018, 0.02]]) for (const face of [1, -1]) {
    const many = [13, 17, 21][row];
    for (let i = 0; i < many; i++) {
      const s = ((i + (row % 2) * 0.5) / many) * 0.72, [P, d, n, c, l] = s < 0.25 ? [S, d1, n1, c1, s] : s < 0.55 ? [E, d2, n2, c2, s - 0.25] : [W, d3, n3, lerp(c2, c3, clamp((s - 0.53) / 0.06)), s - 0.55], tip = clamp((s - 0.55) / 0.17);
      const blend = clamp((s - 0.5) / 0.1), slope = unit(add(c, d, 0.15 + 0.5 * tip));
      feather(b, face > 0 ? 'covert' : 'lining', add(add(add(P, d, l), c, at * (1 - 0.6 * tip)), n, face * (high * (1 - 0.35 * tip) - 0.0015 * (i % 2))), slope, over(n, face), len * (1 - 0.25 * blend * (1 - tip)) * (1 + 0.25 * tip), 0.03 - row * 0.004, { bend: -0.08 - row * 0.05, rows: 7 });
    }
  }
}

export function build(t = 0) {
  const b = new Body(), dy = -0.035 * Math.cos(TAU * (t + 0.02)), P = (x, y, z, r, w) => [x, y + dy, z, r, w];
  b.floating = true;
  b.tube('body', [P(-0.27, 0.035, 0, 0.066, 0.066), P(-0.19, 0.015, 0, 0.1, 0.09), P(-0.07, -0.005, 0, 0.122, 0.108), P(0.07, -0.005, 0, 0.112, 0.1), P(0.2, 0.0, 0, 0.082, 0.078), P(0.31, 0.008, 0, 0.045, 0.055), P(0.36, 0.01, 0, 0.022, 0.045)], { k: 0.04, steps: 10 });
  const hy = -dy * 0.75; // the head holds nearly level while the body rises and falls
  b.tube('head', [P(-0.24, 0.035, 0, 0.075, 0.07), P(-0.32, 0.055 + hy * 0.6, 0, 0.06, 0.055), P(-0.385, 0.07 + hy, 0, 0.0555, 0.048), P(-0.425, 0.066 + hy, 0, 0.041, 0.034)], { k: 0.03, steps: 8 });
  b.tube('beak', [P(-0.437, 0.063 + hy, 0, 0.029, 0.019), P(-0.468, 0.064 + hy, 0, 0.0245, 0.0165), P(-0.497, 0.05 + hy, 0, 0.0165, 0.0115), P(-0.51, 0.028 + hy, 0, 0.0085, 0.007), P(-0.507, 0.01 + hy, 0, 0.003, 0.003)], { k: 0.006, steps: 8 });
  b.tube('jaw', [P(-0.43, 0.041 + hy, 0, 0.011, 0.014), P(-0.485, 0.032 + hy, 0, 0.006, 0.008)], { k: 0.004 });
  for (const s of [1, -1]) {
    b.tube('head', [P(-0.38, 0.094 + hy, s * 0.034, 0.008, 0.011), P(-0.432, 0.086 + hy, s * 0.029, 0.006, 0.01)], { k: 0.012 }); // the brow that makes it look stern
    b.eye('eye', [-0.41, 0.074 + hy + dy, s * 0.0325], 0.0125);
    // Legs folded back under the tail, toes closed.
    b.tube('thigh', [P(0.04, -0.075, s * 0.05, 0.055, 0.045), P(0.15, -0.085, s * 0.045, 0.036, 0.032), P(0.2, -0.075, s * 0.042, 0.02, 0.02)], { k: 0.03 });
    b.tube('leg', [P(0.2, -0.075, s * 0.042, 0.013, 0.013), P(0.28, -0.062, s * 0.04, 0.012, 0.012)], { k: 0.01 });
    for (const [a, l] of [[-0.35, 0.06], [0, 0.07], [0.35, 0.06]]) { b.tube('leg', [P(0.275, -0.062, s * 0.04, 0.012, 0.012), P(0.275 + l * 0.6, -0.066, s * 0.04 + a * 0.05, 0.0095, 0.0095), P(0.275 + l, -0.078, s * 0.04 + a * 0.06, 0.007, 0.007)], { k: 0.008 }); b.tube('claw', [P(0.275 + l, -0.078, s * 0.04 + a * 0.06, 0.006, 0.006), P(0.285 + l, -0.094, s * 0.04 + a * 0.06, 0.0035, 0.0035), P(0.279 + l, -0.106, s * 0.04 + a * 0.06, 0.0015, 0.0015)], { k: 0.003 }); }
    wing(b, t, s, dy);
  }
  const tilt = 0.12 * Math.sin(TAU * t - 0.5);
  for (let i = 0; i < 12; i++) { const q = (i - 5.5) / 5.5, a = q * 21 * R; feather(b, 'tail', [0.27, 0.014 + dy - 0.004 * Math.abs(q) - 0.002 * (i % 2), q * 0.032], unit([Math.cos(a), -0.02 + tilt * 0.6 - 0.05 * Math.abs(q), Math.sin(a)]), unit([-tilt * 0.5, 1, 0]), 0.29 - 0.02 * q * q, 0.032, { bend: tilt * 0.4 }); }
  return b;
}

export const mats = {
  brown: { color: '#3a2616', gloss: 0.12 }, dark: { color: '#251a14', gloss: 0.35 }, flight: { color: '#241812', rgb: [0.017, 0.0095, 0.0065], gloss: 0.1, thin: 0.9 }, under: { color: '#7a6656', gloss: 0.1 }, white: { color: '#dcd8ce', gloss: 0.15 },
  yellow: { color: '#e0a016', gloss: 0.45 }, iris: { color: '#e8c94a', gloss: 0.8 }, pupil: { color: '#0a0806', gloss: 0.95 }, claw: { color: '#17151a', gloss: 0.7 },
};
/** Small overlapping feathers, paler at their edges. */
const plumage = (p) => { const x = p[0] * 34, row = Math.floor(x), a = Math.atan2(p[1], p[2]) * 6 + (row % 2) * 0.5, c = a - Math.floor(a) - 0.5, d = x - row - 0.25 + 1.6 * c * c; return 0.85 + 0.6 * clamp(1 - Math.abs(d - 0.5) / 0.22); };
export function paint(name, u, up, side, p, body, upper) {
  if (name === 'head' || name === 'body') { const a = Math.atan2(p[2], p[1] - 0.02), rag = 0.006 * Math.sin(a * 13) + 0.005 * Math.sin(a * 29 + 1); return p[0] < -0.245 + rag ? 'white' : p[0] > 0.24 - rag ? 'white' : ['brown', plumage(p)]; }
  if (name === 'tail') return ['white', 1 - 0.3 * clamp((Math.abs(up) - 0.72) * 4)];
  if (name === 'beak' || name === 'jaw' || name === 'leg') return 'yellow';
  if (name === 'claw') return 'claw';
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) < e.r * 0.5 ? 'pupil' : 'iris'; }
  const rim = clamp((Math.abs(up) - 0.7) * 4), line = Math.abs(up) < 0.09 ? 1.35 : 1;
  if (name === 'primary') return upper ? ['flight', (0.8 - 0.35 * u + 0.3 * rim) * line] : ['under', (1.1 - 0.5 * u + 0.25 * rim) * line];
  if (name === 'secondary') return upper ? ['flight', (0.85 - 0.15 * u + 0.35 * rim) * line] : ['under', (1.05 - 0.45 * u + 0.25 * rim) * line];
  if (name === 'covert') return ['brown', 0.75 + 0.35 * u + 0.28 * rim * u];
  if (name === 'lining') return ['brown', 1.9 + 0.5 * u + 0.9 * rim * u];
  return ['brown', name === 'arm' || name === 'thigh' ? plumage(p) : 1];
}
export const creature = { view: { from: [-4.6, 1.75, 4.3], to: [-0.02, 0.09, 0], fov: 19, size: 1000 }, motion: { seconds: 1.1, frames: 22 }, still: 0.09, floating: true, fill: 0.42, build, mats, paint, base: 'brown', cell: 0.0055 };
