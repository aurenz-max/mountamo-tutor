/** A goldfish, swimming to the left: the fish to count, so its body is deep and its outline plain. Its tail sways more than its body. Lengths are in fish lengths. */
import { Body, along } from '../../kit/flesh.mjs';

const TAU = 2 * Math.PI, clamp = (t, a = 0, b = 1) => Math.max(a, Math.min(b, t)), mix = (a, b, t) => a + (b - a) * t;
const X = (s) => -0.5 + s, sway = (s, t) => (0.008 - 0.03 * s + 0.1 * s * s) * Math.sin(TAU * (t - 0.8 * s));
//        s, half height, half width, middle
const FORM = [[0.0, 0.03, 0.025, -0.02], [0.03, 0.068, 0.05, -0.016], [0.09, 0.122, 0.085, -0.008], [0.18, 0.178, 0.115, 0], [0.3, 0.214, 0.13, 0.002], [0.42, 0.21, 0.122, 0], [0.54, 0.168, 0.092, 0], [0.64, 0.112, 0.056, 0.004], [0.71, 0.074, 0.032, 0.007], [0.76, 0.062, 0.02, 0.008], [0.79, 0.064, 0.012, 0.008]];
const form = (s) => { const i = clamp(FORM.findIndex(f => f[0] > s) - 1, 0, FORM.length - 2), a = FORM[i], b = FORM[i + 1], t = clamp((s - a[0]) / (b[0] - a[0])); return a.map((v, k) => mix(v, b[k], t)); };

/** A fin in the fish's middle plane: rays from its foot to its edge. `foot` and `edge` are (s, height) lines. */
function fin(b, name, t, foot, edge, { rays = 9, soft = 0.4 } = {}) {
  foot = along(foot, 25); edge = along(edge, 25);
  const at = (l, q) => { const x = q * (l.length - 1), i = Math.min(l.length - 2, Math.floor(x)); return [0, 1].map(k => mix(l[i][k], l[i + 1][k], x - i)); };
  b.sheet(name, Array.from({ length: 9 }, (_, i) => Array.from({ length: rays * 2 + 1 }, (_, j) => { const q = j / (rays * 2), v = i / 8, f = at(foot, q), e = at(edge, q), s = mix(f[0], e[0], v); return [X(s), mix(f[1], e[1], v), sway(s, t - soft * 0.12 * v) + (j % 2 ? 0.0012 : -0.0012)]; })));
}
/** A paired fin that sticks out from the side. */
function paddle(b, name, t, s, y, side, len, wide, out, down, beat) {
  const z0 = form(s)[2] * 0.8, a = out + beat, rays = 7;
  b.sheet(name, Array.from({ length: 9 }, (_, i) => Array.from({ length: rays * 2 + 1 }, (_, j) => { const v = i / 8, q = j / (rays * 2) - 0.5, fan = q * (0.5 + 1.1 * v) * wide, l = len * v * (1 - 1.5 * q * q); return [X(s) + l * Math.cos(a) * Math.cos(down) + fan * 0.5, y - l * Math.sin(down) - fan * 0.85, side * (z0 + l * Math.sin(a)) + sway(s, t) + (j % 2 ? 0.001 : -0.001)]; })));
}

export function build(t = 0) {
  const b = new Body();
  b.floating = true;
  b.tube('body', FORM.map(([s, h, w, y]) => [X(s), y, sway(s, t), w, h]), { axis: [0, 1, 0], k: 0.02, steps: 8 });
  for (const side of [1, -1]) {
    b.eye('eye', [X(0.13), 0.036, sway(0.13, t) + side * form(0.13)[2] * 0.8], 0.036);
    paddle(b, 'low fin', t, 0.31, -0.07, side, 0.15, 0.13, 0.5, 0.35, 0.2 * Math.sin(TAU * t + side));
    paddle(b, 'low fin', t, 0.4, -0.185, side, 0.09, 0.08, 0.3, 0.6, 0.1 * Math.sin(TAU * t + 1 + side));
  }
  fin(b, 'back fin', t, [[0.24, 0.19], [0.42, 0.2], [0.6, 0.125]], [[0.27, 0.245], [0.33, 0.31], [0.43, 0.325], [0.54, 0.29], [0.63, 0.215], [0.645, 0.16]], { rays: 11 });
  fin(b, 'low fin', t, [[0.56, -0.145], [0.68, -0.08]], [[0.575, -0.19], [0.62, -0.23], [0.68, -0.21], [0.71, -0.15], [0.705, -0.1]], { rays: 6 });
  fin(b, 'tail', t, [[0.765, 0.065], [0.78, 0.035], [0.783, 0.008], [0.78, -0.02], [0.765, -0.048]], [[0.86, 0.17], [0.94, 0.225], [1.0, 0.215], [1.015, 0.15], [0.985, 0.075], [0.955, 0.008], [0.985, -0.06], [1.015, -0.135], [1.0, -0.2], [0.94, -0.21], [0.86, -0.155]], { rays: 13, soft: 0.8 });
  return b;
}

// Skin colours from the top of the back to the belly.
const STOPS = [[0.9, '#e2440c'], [0.5, '#f8520f'], [0.1, '#ff661c'], [-0.3, '#ff8338'], [-0.6, '#ffb27a'], [-0.85, '#ffe0c0']], N = 18, hex2 = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const toneAt = (v) => { const i = STOPS.findIndex(q => v > q[0]); if (i === 0) return STOPS[0][1]; if (i < 0) return STOPS.at(-1)[1]; const [a, b] = [STOPS[i - 1], STOPS[i]], t = (a[0] - v) / (a[0] - b[0]), p = hex2(a[1]), q = hex2(b[1]); return '#' + p.map((c, k) => Math.round(mix(c, q[k], t)).toString(16).padStart(2, '0')).join(''); };
// `line: false`: the bands are one skin, so only the fish's outline gets the bright line.
export const mats = { ...Object.fromEntries(Array.from({ length: N }, (_, i) => [`skin${i}`, { color: toneAt(0.95 - (1.85 * i) / (N - 1)), gloss: 0.5, line: false, ...(i % 2 ? { join: `skin${i - 1}` } : {}) }])),
  fin: { color: '#ff7426', rgb: [0.95, 0.24, 0.03], gloss: 0.35, thin: 0.4, step: 1.6 }, white: { color: '#ffffff', gloss: 0.8 }, pupil: { color: '#07080a', gloss: 0.95 } };

export function paint(name, u, up, side, p, body) {
  const s = p[0] + 0.5;
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) < e.r * 0.62 ? 'pupil' : 'white'; }
  if (name !== 'body') return ['fin', (name === 'low fin' ? 1.5 : 1) * (0.94 + 0.14 * Math.cos(((up + 1) / 2) * (name === 'tail' ? 13 : name === 'back fin' ? 11 : 7) * TAU))];
  const f = form(clamp(s, 0.001, 0.785)), v = (p[1] - f[3]) / f[1];
  // The edge of the gill cover and the mouth are fine dark lines, and rows of scales lie behind the gill.
  let g = 1;
  const edge = 0.245 - 0.06 * (v + 0.1) ** 2; if (Math.abs(v) < 0.62) g = 1 - 0.5 * clamp(1 - Math.abs(s - edge) / 0.008);
  if (s < 0.062) g *= 1 - 0.9 * clamp(1.3 - Math.abs(p[1] + 0.034 + 0.25 * s) / 0.0075);
  if (s > edge + 0.02 && Math.abs(v) < 0.8) { const row = p[1] / 0.042, r = Math.round(row), q = (s / 0.052 + (r % 2 ? 0.5 : 0)) % 1 - 0.5, d = Math.hypot(q * 0.052 * 1.1 + 0.008, (row - r) * 0.042); if (q > -0.1) g *= 1 - 0.12 * clamp(1 - Math.abs(d - 0.021) / 0.006); }
  return [`skin${Math.round(clamp((0.95 - v) / 1.85) * (N - 1))}`, g];
}
export const creature = { view: { from: [-1.05, 0.5, 3.3], to: [0.02, 0.02, 0], fov: 17.5, size: 1000 }, motion: { seconds: 1.2, frames: 20 }, still: 0.3, floating: true, build, mats, paint, base: 'skin4', cell: 0.006 };
export { views } from './views.mjs';
