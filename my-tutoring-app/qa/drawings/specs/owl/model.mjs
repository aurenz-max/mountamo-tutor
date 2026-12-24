/** A brown owl with ear tufts, sitting on a branch. It turns its head and blinks. One unit is about 45 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, loop, mix } from '../../kit/legs.mjs';
import { add, unit } from '../../kit/solids.mjs';

const BODY = [[0.1, 0.1, 0.1, 0.12], [0.05, 0.26, 0.19, 0.19], [0.005, 0.48, 0.222, 0.228], [-0.01, 0.68, 0.205, 0.215], [-0.01, 0.82, 0.17, 0.185]]; // x, y, half depth, half width
const turn = loop([[0, 0], [0.15, 0], [0.32, 26], [0.5, 26], [0.66, -14], [0.84, -12]]);
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
export function build(t = 0) {
  const b = new Body(), r = seeded(17), br = 1 + 0.012 * Math.sin(TAU * t * 2);
  b.floating = true;
  b.blink = Math.max(0, 1 - Math.abs(t - 0.24) / 0.05, 1 - Math.abs(t - 0.6) / 0.05);
  b.tube('body', BODY.map(([x, y, d, w]) => [x, y, 0, d * br, w * br]), { k: 0.06, steps: 8 });
  const yaw = turn(t), H = frame([0.0, 0.93, 0], 0, { yaw: -yaw }), put = (f, u, z) => H(f, u, z), dir = (f, u, z) => { const a = H(0, 0, 0), c = H(f, u, z); return unit([c[0] - a[0], c[1] - a[1], c[2] - a[2]]); };
  b.tube('head', [[...put(-0.04, 0.0, 0), 0.19, 0.195], [...put(0.045, 0.01, 0), 0.178, 0.195]], { k: 0.06 });
  for (const s of [1, -1]) b.tube('head', [[...put(0.08, 0.0, s * 0.09), 0.12, 0.1]], { k: 0.05 });
  // Each eye sits in a round disc of stiff feathers that gathers sound. The discs are painted on the head.
  b.discs = [1, -1].map((s) => b.outside(put(0.19, 0.012, s * 0.096), dir(0.9, 0.02, s * 0.42), 0));
  for (const s of [1, -1]) {
    b.eye('eye', b.outside(put(0.19, 0.018, s * 0.088), dir(0.93, 0.02, s * 0.36), -0.012), 0.044);
    const w = (f, u, z) => b.outside(put(f, u, z), dir(0.9, 0.2, z), -0.006);
    b.tube('brow', [[...w(0.21, 0.05, s * 0.026), 0.016, 0.016], [...w(0.2, 0.082, s * 0.07), 0.019, 0.022], [...w(0.16, 0.122, s * 0.122), 0.014, 0.018]], { k: 0.03, steps: 5 });
    for (let i = 0; i < 7; i++) { const q = i / 6; b.lock('tuft', [put(0.1 - 0.03 * q, 0.13, s * (0.085 + 0.045 * q)), put(0.085 - 0.03 * q, 0.2 - 0.01 * q, s * (0.12 + 0.05 * q)), put(0.05 - 0.02 * q, 0.29 - 0.05 * Math.abs(q - 0.4), s * (0.15 + 0.05 * q))], 0.017, { flat: 0.4, n: 8, face: [-1, 0, 0], root: 0.9, tip: 0.1 }); }
  }
  b.tube('beak', [[...put(0.205, -0.01, 0), 0.022, 0.02], [...put(0.24, -0.045, 0), 0.02, 0.0165], [...put(0.232, -0.085, 0), 0.005, 0.005]], { k: 0.01, steps: 6 });
  // Small feathers in overlapping rows, from the bottom up.
  const at = (y) => { const k = clamp(BODY.findIndex((c) => c[1] > y), 1, BODY.length - 1), a = BODY[k - 1], c = BODY[k], f = clamp((y - a[1]) / (c[1] - a[1])); return a.map((v, j) => mix(v, c[j], f)); };
  for (let row = 0; row < 10; row++) { const y = 0.21 + 0.066 * row, c = at(y), m = 15; for (let i = 0; i < m; i++) { const a = ((i + (row % 2) * 0.5 + 0.28 * (r() - 0.5)) / m) * TAU, n = unit([Math.cos(a), 0.12, Math.sin(a)]); if (row > 8 && Math.cos(a) > 0.5) continue; b.feather('plume', [c[0] + c[2] * Math.cos(a), y, c[3] * Math.sin(a)], unit([0.12 * Math.cos(a), -1, 0.1 * Math.sin(a)]), n, 0.115 + 0.05 * r(), 0.056, { rows: 6, hug: 0.012 }); } }
  for (let i = 0; i < 22; i++) { const a = 1.15 + (i / 21) * (TAU - 2.3), n = unit(add([0, 0.2, 0], dir(Math.cos(a), 0, Math.sin(a)))), q = i % 2; b.feather('plume', add(add([0, 0.96 + 0.05 * q, 0], n, 0.17), [0, 0, 0]), unit([n[0] * 0.2, -1, n[2] * 0.2]), n, 0.13, 0.042, { rows: 7, hug: 0.012 }); }
  for (const s of [1, -1]) {
    // Folded wings lie along the sides.
    for (const [name, m, len, y0, x0, x1, wide, hug] of [['wing', 7, 0.42, 0.52, -0.06, 0.14, 0.05, 0.026], ['wing', 7, 0.27, 0.62, -0.08, 0.13, 0.05, 0.034], ['wing', 7, 0.17, 0.72, -0.08, 0.13, 0.048, 0.042], ['wing', 6, 0.12, 0.79, -0.06, 0.11, 0.046, 0.046]]) for (let i = 0; i < m; i++) { const q = i / (m - 1); b.feather(name, [mix(x0, x1, q), y0 + 0.02 * q, s * 0.2], unit([0.24 + 0.16 * q, -1, -s * 0.12]), unit([mix(-0.35, 0.45, q), 0.05, s]), len * (0.85 + 0.2 * q), wide, { rows: 10, hug }); }
    for (let i = 0; i < 4; i++) b.feather('tail', [0.13, 0.2, s * (0.02 + 0.03 * i)], unit([0.3, -1, s * 0.05 * i]), unit([1, 0.3, s * 0.2 * i]), 0.36 - 0.02 * i, 0.045, { rows: 9 });
    b.tube('foot', [[0.02, 0.17, s * 0.1, 0.075, 0.07], [-0.035, 0.075, s * 0.1, 0.045, 0.045]], { k: 0.04 });
    for (const z of [-0.036, 0, 0.036]) { b.tube('foot', [[-0.03, 0.065, s * 0.1 + z * 0.6, 0.024, 0.023], [-0.095, 0.05, s * 0.1 + z * 1.1, 0.022, 0.021], [-0.125, 0.005, s * 0.1 + z * 1.2, 0.017, 0.017]], { k: 0.012, steps: 5 }); b.lock('claw', [[-0.124, 0.005, s * 0.1 + z * 1.2], [-0.137, -0.025, s * 0.1 + z * 1.2], [-0.122, -0.06, s * 0.1 + z * 1.2]], 0.0105, { flat: 1, n: 7, root: 1, tip: 0.12 }); }
  }
  b.tube('branch', [[0.12, -0.04, -0.62, 0.05, 0.05], [0.02, -0.025, -0.3, 0.06, 0.06], [-0.02, -0.03, 0.0, 0.066, 0.066], [-0.0, -0.035, 0.32, 0.07, 0.07], [0.06, -0.08, 0.68, 0.078, 0.078]].map(([x, y, z, q, w]) => [x - 0.0, y, z, q, w]), { k: 0.02, steps: 8, axis: [1, 0, 0] });
  b.tube('branch', [[0.0, -0.03, 0.36, 0.045, 0.045], [-0.1, 0.05, 0.47, 0.03, 0.03], [-0.15, 0.13, 0.52, 0.018, 0.018]], { k: 0.03, axis: [1, 0, 0] });
  for (const [p, d, q] of [[[-0.15, 0.13, 0.52], [-0.3, 1, 0.15], [-0.8, 0.25, 0.5]], [[-0.11, 0.07, 0.48], [-0.5, 0.35, 0.8], [-0.6, 0.6, 0.2]], [[-0.13, 0.1, 0.5], [-0.35, 0.8, -0.75], [-0.8, 0.2, 0.3]]]) b.feather('leaf', p, unit(d), unit(q), 0.17, 0.05, { rows: 12, bend: -0.12 });
  return b;
}

export const mats = { brown: { color: '#6e4d2e', gloss: 0.2 }, pale: { color: '#a88c64', gloss: 0.18 }, dark: { color: '#2b1f17', gloss: 0.22 }, iris: { color: '#cf8a12', gloss: 0.92 }, pupil: { color: '#080707', gloss: 0.97 }, beak: { color: '#3a3430', gloss: 0.6 }, bark: { color: '#5d4a3a', gloss: 0.15 }, leaf: { color: '#3f6b2c', gloss: 0.35 }, claw: { color: '#1c1918', gloss: 0.6 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'beak' || name === 'claw') return name;
  if (name === 'leaf') return ['leaf', Math.abs(up) < 0.09 ? 1.4 : 1 + 0.12 * Math.sin((u * 9 + Math.abs(up) * 2.4) * TAU * 0.5)];
  if (name === 'branch') { const a = Math.atan2(side, up); return ['bark', 1 + 0.24 * Math.sin(a * 9 + 3 * Math.sin(u * 17)) + 0.14 * Math.sin(a * 19 + u * 60)]; }
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.hypot(...c.at.map((v, i) => v - p[i])) < Math.hypot(...a.at.map((v, i) => v - p[i])) ? c : a)), d = p.map((v, i) => (v - e.at[i]) / e.r); if (d[1] > 1 - 2.05 * body.blink) return ['brown', 1.1]; const o = body.eyes[0] === e ? body.eyes[1] : body.eyes[0], g = unit([-(1), 0, 0]), ax = unit([e.at[0] - o.at[0], 0, e.at[2] - o.at[2]]), f = unit([-Math.abs(ax[2]), 0, ax[0] * Math.sign(ax[2] || 1)]), k = d[0] * (f[0] + 0.3 * ax[0]) + d[2] * (f[2] + 0.3 * ax[2]) + 0 * g[0]; return k > 0.82 ? 'pupil' : k > 0.28 ? 'iris' : 'pupil'; }
  if (name === 'brow') return ['pale', 1.5];
  if (name === 'tuft') return side > 0 ? ['dark', 1.3] : ['brown', 0.8];
  if (name === 'plume') { // pale feathers with a dark streak and bars on the front, brown behind
    const front = p[0] < 0.02 - 0.0 && p[1] < 0.82, shaft = Math.abs(up) < 0.16 + 0.08 * u, bar = (u * 3.2 + 0.2) % 1 < 0.26 && u > 0.2;
    return front ? ['pale', shaft && u > 0.25 ? 0.5 : (p[1] * 34 + 0.5 * Math.sin(p[2] * 40)) % 1 < 0.3 ? 0.82 : 1.15] : ['brown', shaft ? 0.5 : bar ? 0.8 : 1];
  }
  if (name === 'wing' || name === 'tail') return ['brown', (u * (name === 'tail' ? 4 : 3) + 0.1) % 1 < 0.33 ? 0.5 : u > 0.92 ? 1.6 : 1];
  if (name === 'foot') return ['pale', 1.1 * (1 + 0.12 * hair(p[1] * 2, p[2] * 2))];
  if (name === 'head') {
    const e = body.discs.map((c) => [Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]), c]).sort((a, c) => a[0] - c[0])[0], d = e[0] / 0.112, a = Math.atan2(p[1] - e[1][1], p[2] - e[1][2]);
    if (d < 1) return ['pale', (1.25 - 0.5 * ease(clamp((d - 0.35) / 0.6))) * (1 + 0.12 * Math.sin(a * 24 + 2 * Math.sin(d * 9)))];
    if (d < 1.15 && p[0] < 0) return ['dark', 1.2];
  }
  return ['brown', 0.9 * (1 + 0.14 * hair(p[1] * 1.5, p[2] * 1.5 + p[0]))];
}
export const creature = { view: { from: [-7.0, 1.7, 4.6], to: [0.0, 0.52, 0.0], fov: 10.5, size: 1000 }, motion: { seconds: 4.2, frames: 20 }, still: 0.02, step: 0.085, fill: 0.3, floating: true, build, mats, paint, base: 'brown', cell: 0.0072 };
export { views } from './views.mjs';
