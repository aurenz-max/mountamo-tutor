/** A rainbow trout, swimming to the left. A wave runs down the body and grows toward the tail, as it does in the real fish. Lengths are in fish lengths. */
import { Body, along } from '../../kit/flesh.mjs';

const TAU = 2 * Math.PI, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => t * t * (3 - 2 * t);
const X = (s) => -0.5 + s, sway = (s, t) => (0.012 - 0.035 * s + 0.105 * s * s) * Math.sin(TAU * (t - 0.95 * s));
//        s, half height, half width, middle
const FORM = [[0.0, 0.012, 0.012, -0.012], [0.025, 0.03, 0.024, -0.009], [0.07, 0.052, 0.038, -0.004], [0.14, 0.077, 0.052, 0], [0.24, 0.1, 0.063, -0.002], [0.36, 0.112, 0.068, -0.004], [0.5, 0.106, 0.062, -0.003], [0.63, 0.085, 0.048, 0], [0.75, 0.059, 0.032, 0.003], [0.84, 0.044, 0.021, 0.004], [0.9, 0.044, 0.014, 0.004], [0.925, 0.05, 0.008, 0.004]];
const form = (s) => { const i = clamp(FORM.findIndex(f => f[0] > s) - 1, 0, FORM.length - 2), a = FORM[i], b = FORM[i + 1], t = clamp((s - a[0]) / (b[0] - a[0])); return a.map((v, k) => mix(v, b[k], t)); };

/** A fin in the fish's middle plane: rays from its foot to its edge. `foot` and `edge` are (s, height) lines. */
function fin(b, name, t, foot, edge, { rays = 15, cup = 0, soft = 0.4 } = {}) {
  foot = along(foot, 25); edge = along(edge, 25);
  const at = (l, q) => { const x = q * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return [0, 1].map(k => mix(l[i][k], l[i + 1][k], x - i)); };
  b.sheet(name, Array.from({ length: 9 }, (_, i) => Array.from({ length: rays * 2 + 1 }, (_, j) => { const q = j / (rays * 2), v = i / 8, f = at(foot, q), e = at(edge, q), s = mix(f[0], e[0], v), y = mix(f[1], e[1], v); return [X(s), y, sway(s, t - soft * 0.12 * v) + cup * v * v * Math.sin(q * Math.PI) + (j % 2 ? 0.0012 : -0.0012)]; })));
}
/** A paired fin that sticks out from the side. */
function paddle(b, name, t, s, y, side, len, wide, out, down, beat) {
  const f = form(s), z0 = f[2] * 0.72, a = out + beat, rays = 11;
  b.sheet(name, Array.from({ length: 9 }, (_, i) => Array.from({ length: rays * 2 + 1 }, (_, j) => { const v = i / 8, q = j / (rays * 2) - 0.5, fan = q * (0.5 + 1.1 * v) * wide, l = len * v * (1 - 0.45 * Math.max(0, q + 0.1) - 1.6 * q * q); return [X(s) + l * Math.cos(a) * Math.cos(down) + fan * 0.5, y - l * Math.sin(down) - fan * 0.85, side * (z0 + l * Math.sin(a)) + sway(s, t) + (j % 2 ? 0.001 : -0.001)]; })));
}

export function build(t = 0) {
  const b = new Body();
  b.floating = true;
  b.tube('body', FORM.map(([s, h, w, y]) => [X(s), y, sway(s, t), w, h]), { axis: [0, 1, 0], k: 0.02, steps: 8 });
  const m = 0.004 * (0.5 + 0.5 * Math.sin(TAU * t)); // it breathes: the jaw and gill covers open a little
  b.tube('body', [[X(0.012), -0.026 - m, sway(0.02, t), 0.013, 0.007], [X(0.06), -0.042 - m * 0.6, sway(0.06, t), 0.025, 0.012], [X(0.12), -0.056, sway(0.12, t), 0.03, 0.02]], { axis: [0, 1, 0], k: 0.012 });
  for (const side of [1, -1]) {
    const Z = (s, k) => sway(s, t) + side * form(s)[2] * k;
    b.tube('body', [[X(0.15), 0.005, Z(0.15, 0.62), 0.024 + m, 0.05], [X(0.195), -0.006, Z(0.195, 0.66) + side * m * 0.6, 0.0225, 0.056]], { axis: [0, 1, 0], k: 0.006 }); // gill cover
    b.eye('eye', [X(0.085), 0.0165, Z(0.085, 0.72)], 0.0165);
    paddle(b, 'low fin', t, 0.225, -0.062, side, 0.115, 0.045, 0.42, 0.42, 0.16 * Math.sin(TAU * t + side));
    paddle(b, 'low fin', t, 0.53, -0.092, side, 0.085, 0.045, 0.3, 0.45, 0.1 * Math.sin(TAU * t + 1 + side));
  }
  fin(b, 'back fin', t, [[0.4, 0.1], [0.55, 0.088]], [[0.445, 0.165], [0.485, 0.17], [0.53, 0.145], [0.585, 0.112]]);
  fin(b, 'little fin', t, [[0.765, 0.055], [0.785, 0.051]], [[0.785, 0.078], [0.81, 0.077], [0.815, 0.062]], { rays: 4 });
  fin(b, 'low fin', t, [[0.655, -0.074], [0.755, -0.052]], [[0.7, -0.142], [0.74, -0.128], [0.775, -0.098], [0.79, -0.068]]);
  fin(b, 'tail', t, [[0.9, 0.046], [0.915, 0.02], [0.918, 0.004], [0.915, -0.012], [0.9, -0.038]], [[1.02, 0.132], [1.045, 0.118], [1.032, 0.07], [1.018, 0.034], [1.01, 0.004], [1.018, -0.028], [1.032, -0.066], [1.045, -0.114], [1.02, -0.128]], { rays: 22, soft: 0.8 });
  return b;
}

// Skin colours from the top of the back to the belly.
const STOPS = [[0.85, '#2f3a20'], [0.55, '#485034'], [0.32, '#6a6a4a'], [0.16, '#94805f'], [0.04, '#a9736a'], [-0.1, '#b07a74'], [-0.24, '#b39d93'], [-0.45, '#b6b5ab'], [-0.75, '#d6d8d2']], N = 20, hex2 = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toneAt = (v) => { const i = STOPS.findIndex(q => v > q[0]); if (i === 0) return STOPS[0][1]; if (i < 0) return STOPS.at(-1)[1]; const [a, b] = [STOPS[i - 1], STOPS[i]], t = (a[0] - v) / (a[0] - b[0]), p = hex2(a[1]), q = hex2(b[1]); return '#' + p.map((c, k) => Math.round(mix(c, q[k], t)).toString(16).padStart(2, '0')).join(''); };
const TONES = Array.from({ length: N }, (_, i) => toneAt(0.9 - (1.7 * i) / (N - 1)));
// `line: false`: the bands and spots are one skin, so only the fish's outline gets the bright line.
export const mats = { ...Object.fromEntries(TONES.map((color, i) => [`skin${i}`, { color, gloss: 0.5, line: false, ...(i % 2 ? { join: `skin${i - 1}` } : {}) }])), 
  fin: { color: '#76744a', rgb: [0.18, 0.17, 0.07], gloss: 0.35, thin: 0.7, step: 1.6 }, lowfin: { color: '#b5704f', rgb: [0.46, 0.16, 0.08], gloss: 0.35, thin: 0.5, step: 1.6 }, gold: { color: '#c9a240', gloss: 0.8 }, pupil: { color: '#07080a', gloss: 0.95 }, spot: { color: '#14170f', gloss: 0.5, spot: true, line: false, step: 2.5 } };

const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647, r = seeded(29), SPOTS = [];
for (let i = 0; i < 3000 && SPOTS.length < 420; i++) { const s = 0.06 + 0.87 * r(), v = -0.25 + 1.2 * r(), size = (s < 0.2 ? 0.0019 : 0.0026) + 0.0022 * r(); if (r() < clamp(v * 1.1 + 0.25 + 0.6 * (s - 0.4)) && SPOTS.every(q => Math.hypot(q[0] - s, (q[1] - v) * 0.1) > 0.0115)) SPOTS.push([s, v, size]); }
const NEAR = Array.from({ length: 101 }, (_, i) => SPOTS.filter(q => Math.abs(q[0] - i / 100) < 0.016));
const FINSPOT = Array.from({ length: 70 }, () => [r(), r()]);
export function paint(name, u, up, side, p, body) {
  const s = p[0] + 0.5;
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) < e.r * 0.58 ? 'pupil' : 'gold'; }
  if (name !== 'body') {
    const across = (up + 1) / 2, rays = name === 'low fin' ? 11 : name === 'tail' ? 22 : 15, ray = 0.86 + 0.24 * Math.cos(across * rays * TAU);
    if (name === 'low fin') return ['lowfin', ray * (u > 0.88 ? 1.7 : 1)];
    if (FINSPOT.some(([a, c]) => Math.hypot((a - u) * 0.09, (c - across) * (name === 'tail' ? 0.2 : 0.13)) < 0.0036)) return [['fin', ray], ['spot']];
    return ['fin', ray];
  }
  const f = form(clamp(s, 0.001, 0.92)), v = (p[1] - f[3]) / f[1];
  // The edge of the gill cover and the mouth are fine dark lines.
  let g = 1;
  const edge = 0.222 - 0.055 * (v + 0.1) ** 2; if (v > -0.75 && v < 0.62) g = 1 - 0.55 * clamp(1 - Math.abs(s - edge) / 0.0045);
  const lip = -0.0175 - 0.24 * (s - 0.0) ; if (s < 0.085) g *= 1 - 0.75 * clamp(1 - Math.abs(p[1] - lip) / 0.0032);
  const w = v + 0.02 * Math.sin(s * 34) + 0.012 * Math.sin(s * 120);
  const skin = [`skin${Math.round(clamp((0.9 - w) / 1.7) * (N - 1))}`, g];
  return NEAR[clamp(Math.round(s * 100), 0, 100)].some(([a, c, size]) => Math.hypot(a - s, (c - v) * f[1]) < size) ? [skin, ['spot']] : skin;
}
export const creature = { view: { from: [-1.05, 0.62, 3.3], to: [0.02, 0.01, 0], fov: 17.5, size: 1000 }, motion: { seconds: 0.95, frames: 20 }, still: 0.3, floating: true, build, mats, paint, base: 'skin4', cell: 0.0042 };
export { views } from './views.mjs';
