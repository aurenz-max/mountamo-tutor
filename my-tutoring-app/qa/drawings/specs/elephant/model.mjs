/** An African savanna elephant bull walking to the left. Drawn at half life size (3.2 m at the shoulder is 1.5 here). */
import { Body, along } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, mix, step } from '../../kit/legs.mjs';

const WALK = { down: 0.7, stride: 0.52, lift: 0.75, curl: 0.42 }, ORDER = { LH: 0, LF: 0.22, RH: 0.5, RF: 0.72 }; // it never has all four feet off the ground

/** A pillar leg: the foot is a broad round pad with nails along the front. */
function pillar(b, n, t, side, dy) {
  const fore = n[1] === 'F', s = step(t, fore, WALK), z = side * (fore ? 0.2 : 0.19), top = fore ? [-0.46 + s.x * 0.22, 0.92 + dy] : [0.52 + s.x * 0.12, 0.94 + dy], x = (fore ? -0.47 : 0.55) + s.x;
  const a = (-s.tilt * 0.8 * Math.PI) / 180, foot = (f, u, w) => { const f0 = f - 0.13; return [x - 0.13 - (f0 * Math.cos(a) - u * Math.sin(a)), s.y + f0 * Math.sin(a) + u * Math.cos(a), z + w]; }; // it rolls off the toes
  const ankle = foot(0.0, 0.17, 0), knee = joint(top, ankle, fore ? 0.38 : 0.4, fore ? 0.372 : 0.385, -1);
  const L = (name, st, k = 0.05) => b.tube(`${n} ${name}`, st, { k, steps: 7 });
  if (fore) {
    L('shoulder', [[top[0] + 0.02, top[1] + 0.2, side * 0.23, 0.2, 0.1], [top[0], top[1], side * 0.25, 0.2, 0.11], [mix(top[0], knee[0], 0.4), mix(top[1], knee[1], 0.4), side * 0.23, 0.16, 0.12]], 0.09);
    L('leg', [[top[0], top[1] - 0.05, z, 0.17, 0.13], [mix(top[0], knee[0], 0.55), mix(top[1], knee[1], 0.55), z, 0.135, 0.12], [knee[0], knee[1], z, 0.112, 0.108], [mix(knee[0], ankle[0], 0.55), mix(knee[1], ankle[1], 0.55), z, 0.096, 0.096], [ankle[0], ankle[1], z, 0.104, 0.104], [...foot(0, 0.1, 0), 0.114, 0.114]]);
  } else {
    L('thigh', [[top[0] + 0.04, top[1] + 0.12, side * 0.2, 0.26, 0.13], [mix(top[0], knee[0], 0.4) + 0.02, mix(top[1], knee[1], 0.4), side * 0.215, 0.22, 0.13], [knee[0] + 0.01, knee[1] + 0.03, z, 0.15, 0.12]], 0.09);
    L('leg', [[knee[0], knee[1] + 0.05, z, 0.145, 0.12], [mix(knee[0], ankle[0], 0.45), mix(knee[1], ankle[1], 0.45), z, 0.108, 0.1], [mix(knee[0], ankle[0], 0.8) + 0.015, mix(knee[1], ankle[1], 0.8), z, 0.098, 0.092], [ankle[0], ankle[1], z, 0.1, 0.096], [...foot(0, 0.1, 0), 0.116, 0.102]]);
  }
  const ring = (u, r) => Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * TAU; return foot(r * Math.cos(q) * (fore ? 1 : 1.06), u, r * Math.sin(q) * (fore ? 1 : 0.92)); });
  b.loft(`${n} foot`, [ring(0.13, 0.098), ring(0.09, 0.114), ring(0.05, 0.128), ring(0.02, 0.13), ring(0.004, 0.122), ring(0, 0.1)], { cap: true });
  for (const q of fore ? [-0.95, -0.48, 0, 0.48, 0.95] : [-0.75, -0.25, 0.25, 0.75]) {
    b.tube(`${n} nail`, [[...foot(0.116 * Math.cos(q), 0.036, 0.116 * Math.sin(q) * (fore ? 1 : 0.92)), 0.031, 0.029]], { k: 0.004 });
  }
}

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), nod = Math.cos(2 * TAU * (t - 0.1)), Y = (l) => l.map(p => [p[0], p[1] + dy, ...p.slice(2)]), hd = dy - 0.012 * nod, h = (l) => l.map(p => [p[0], p[1] + hd, ...p.slice(2)]);
  b.tube('trunk', Y([[-0.72, 1.06, 0, 0.26, 0.2], [-0.52, 1.02, 0, 0.4, 0.3], [-0.25, 0.96, 0, 0.42, 0.37], [0.05, 0.93, 0, 0.42, 0.41], [0.32, 0.96, 0, 0.43, 0.39], [0.55, 1.0, 0, 0.41, 0.33], [0.74, 1.0, 0, 0.32, 0.26], [0.86, 0.97, 0, 0.18, 0.16]]), { k: 0.06, steps: 12 });
  b.tube('trunk', Y([[-0.5, 1.4, 0, 0.09, 0.07], [-0.2, 1.33, 0, 0.07, 0.06], [0.1, 1.33, 0, 0.07, 0.06], [0.4, 1.385, 0, 0.08, 0.06], [0.68, 1.29, 0, 0.07, 0.06]]), { k: 0.1, steps: 8 }); // the back dips in the middle
  b.tube('head', h([[-0.7, 1.24, 0, 0.27, 0.2], [-0.86, 1.28, 0, 0.255, 0.2], [-0.98, 1.21, 0, 0.2, 0.175], [-1.05, 1.08, 0, 0.16, 0.14]]), { k: 0.07, steps: 8 });
  b.tube('head', h([[-0.8, 1.02, 0, 0.14, 0.12], [-0.93, 0.92, 0, 0.08, 0.075], [-1.0, 0.86, 0, 0.045, 0.045]]), { k: 0.06 }); // lower jaw
  const sw = (q) => 0.09 * q * Math.sin(TAU * t - 1.4 * q), sx = (q) => 0.05 * q * Math.sin(TAU * t - 1.4 * q + 1);
  b.tube('nose', [[-1.02, 1.12, 0, 0.16, 0.135], [-1.1, 0.95, 0, 0.128, 0.115], [-1.155, 0.74, sw(0.3), 0.1, 0.095], [-1.165, 0.52, sw(0.55), 0.078, 0.076], [-1.14, 0.32, sw(0.78), 0.06, 0.06], [-1.15, 0.18, sw(0.92), 0.048, 0.048], [-1.23, 0.115, sw(1), 0.041, 0.042], [-1.31, 0.15, sw(1), 0.036, 0.038]].map((p, i) => [p[0] + sx(i / 7), p[1] + hd * (1 - i / 7), ...p.slice(2)]), { k: 0.05, steps: 12 });
  for (const s of [1, -1]) {
    b.tube('head', h([[-0.96, 1.05, s * 0.1, 0.085, 0.06], [-1.04, 0.95, s * 0.1, 0.058, 0.052]]), { k: 0.05 }); // the root of the tusk
    b.lock('tusk', h([[-1.02, 0.96, s * 0.105], [-1.1, 0.84, s * 0.14], [-1.21, 0.75, s * 0.165], [-1.34, 0.73, s * 0.165], [-1.45, 0.775, s * 0.15]]), 0.036, { flat: 1, n: 16, tip: 0.12, root: 1 });
    b.tube('head', h([[-0.95, 1.255, s * 0.155, 0.03, 0.03]]), { k: 0.05 });
    b.eye('eye', b.outside([-0.995, 1.2 + hd, s * 0.08], [-0.3, 0, s * 0.954], -0.009), 0.0185);
    // The ear: a wide fan with a drooping lower corner. It swings on its front edge.
    const root = along([[-0.76, 1.47, 0], [-0.8, 1.34, 0], [-0.82, 1.18, 0], [-0.8, 1.03, 0]], 24), rim = along([[-0.75, 1.475, 0], [-0.55, 1.51, 0], [-0.32, 1.46, 0], [-0.2, 1.27, 0], [-0.24, 1.05, 0], [-0.4, 0.84, 0], [-0.58, 0.7, 0], [-0.7, 0.69, 0], [-0.77, 0.86, 0], [-0.79, 0.99, 0]], 24), open = 0.68 + 0.13 * Math.sin(TAU * t + (s > 0 ? 0 : 0.4));
    const face = (lift) => Array.from({ length: 16 }, (_, i) => { const q = i / 15; return root.map((r, j) => { const x = mix(r[0], rim[j][0], q), back = x - r[0], v = j / 23, wave = 0.022 * q * q * Math.sin(v * 15 + 1.5 * Math.sin(TAU * t)); return [r[0] + back * Math.cos(open), mix(r[1], rim[j][1], q) + hd, s * (0.215 + back * Math.sin(open) + 0.05 * Math.sin(Math.PI * q) + wave + lift)]; }); });
    b.sheet('ear', face(0));
  }
  for (const [n, at] of Object.entries(ORDER)) pillar(b, n, t - at, n[0] === 'L' ? 1 : -1, dy);
  const s1 = 0.09 * Math.sin(TAU * t - 0.6), s2 = 0.15 * Math.sin(TAU * t - 1.5);
  b.tube('tail', [[0.93, 1.12 + dy, 0, 0.045, 0.04], [1.0, 0.98 + dy, s1 * 0.3, 0.028, 0.026], [1.02, 0.75, s1 * 0.8, 0.018, 0.018], [1.015, 0.52, s2, 0.013, 0.013]], { k: 0.04, steps: 8 });
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU; b.lock('tuft', [[1.015, 0.55, s2 * 0.95], [1.015 + 0.018 * Math.cos(a), 0.46, s2 * 1.08 + 0.018 * Math.sin(a)], [1.01 + 0.024 * Math.cos(a), 0.36 + 0.02 * (i % 3), s2 * 1.25 + 0.024 * Math.sin(a)]], 0.01, { n: 6 }); }
  return b;
}

export const mats = { hide: { color: '#7b736c', gloss: 0.16 }, ear: { color: '#776d66', gloss: 0.16 }, ivory: { color: '#d8cbb0', gloss: 0.5 }, dark: { color: '#1f1b1a', gloss: 0.3 }, eye: { color: '#140c08', gloss: 0.95 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'tusk') return 'ivory';
  if (name === 'tuft') return 'dark';
  if (name.endsWith('nail')) return ['hide', 1.32];
  if (name === 'ear') return ['ear', 1.02 - 0.1 * ease(clamp(u))];
  const dust = 1 - 0.22 * clamp(1 - p[1] / 0.3);
  if (name === 'nose') return ['hide', (up < 0.55 ? 1 - 0.16 * Math.max(0, Math.sin(u * 150)) ** 3 : 1) * dust]; // creases across the trunk
  if (name.endsWith('leg')) return ['hide', (1 - 0.13 * Math.max(0, Math.sin(p[1] * 95 + 1.5 * Math.sin(p[2] * 20))) ** 4) * dust];
  const fold = Math.max(0, Math.sin(p[0] * 34 + p[1] * 21 + 3 * Math.sin(p[1] * 13) + 2 * Math.sin(p[0] * 9))) ** 8 + Math.max(0, Math.sin(p[1] * 41 - p[0] * 17 + 2.5 * Math.sin(p[0] * 12))) ** 8;
  return ['hide', dust * (1 - 0.07 * fold)];
}
export const creature = { view: { from: [-5.6, 2.1, 9.4], to: [-0.12, 0.76, 0], fov: 15.5, size: 1000 }, motion: { seconds: 1.9, frames: 24 }, still: 0.33, step: 0.045, fill: 0.2, build, mats, paint, base: 'hide', cell: 0.0105 };
export { views } from './views.mjs';
