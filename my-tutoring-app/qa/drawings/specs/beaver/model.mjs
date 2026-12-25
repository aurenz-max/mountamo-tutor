/** A beaver sitting up and holding a stick, facing left. One unit is about 60 cm. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';
import { inFrame, ear, eyes, sole, about, moved } from '../../kit/critters.mjs';

/** It gnaws the stick, and then slaps its flat tail. */
export function build(t = 0) {
  const gnaw = Math.sin(4 * TAU * t) * clamp((0.75 - t) * 8), slap = t > 0.62 ? Math.sin((TAU / 2) * ((t - 0.62) / 0.38)) ** 2 : 0;
  const move = (p, name) => {
    if (name === 'tail') return about(p, [0.42, 0.1], 24 * slap * ease(clamp((p[0] - 0.42) / 0.3)));
    if (name === 'stick' || (name === 'foot' && p[1] > 0.4)) return [p[0], p[1] + 0.012 * gnaw, p[2]];
    return about(p, [-0.14, 0.84], 3 * gnaw * clamp((p[1] - 0.8) / 0.12));
  };
  const body = new Body(), b = moved(body, move);
  b.tube('coat', [[0.34, 0.2, 0, 0.18, 0.2], [0.2, 0.31, 0, 0.3, 0.3], [0.02, 0.5, 0, 0.275, 0.26], [-0.1, 0.7, 0, 0.205, 0.2], [-0.16, 0.84, 0, 0.165, 0.165]], { k: 0.06, steps: 10 });
  const H = frame([-0.22, 0.97], -8), T = inFrame(b, H, 0.04);
  T('coat', [[-0.05, 0.0, 0, 0.175, 0.17], [0.05, 0.01, 0, 0.18, 0.175], [0.15, -0.02, 0, 0.13, 0.13]], { steps: 7 });
  T('muzzle', [[0.16, -0.055, 0, 0.1, 0.11], [0.25, -0.055, 0, 0.08, 0.09]], { k: 0.04 });
  T('nose', [[0.32, -0.015, 0, 0.032, 0.045]], { k: 0.012 });
  T('muzzle', [[0.12, -0.15, 0, 0.05, 0.07], [0.2, -0.155, 0, 0.03, 0.045]], { k: 0.03 });
  for (const s of [1, -1]) {
    T('muzzle', [[0.25, -0.08, s * 0.045, 0.055, 0.05]], { k: 0.025 });
    b.loft('tooth', Array.from({ length: 6 }, (_, i) => { const q = i / 5; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, c], j, l) => { const n = l[(j + 1) % 4]; return [0, 0.5].map(k => H(0.285 - 0.012 * q + 0.011 * (a + (n[0] - a) * k), -0.115 - 0.085 * q, s * 0.022 + 0.018 * (c + (n[1] - c) * k))); }); }), { cap: true });
    ear(b, H, s, { f: -0.05, u: 0.11, z: 0.12, tall: 0.08, wide: 0.045, out: 0.025 });
    b.tube('coat', [[-0.12, 0.64, s * 0.17, 0.1, 0.075], [-0.24, 0.52, s * 0.2, 0.066, 0.058], [-0.4, 0.55, s * 0.17, 0.045, 0.045]], { k: 0.04, steps: 6 });
    for (let i = 0; i < 4; i++) b.tube('foot', [[-0.4, 0.57, s * (0.15 + i * 0.022), 0.017, 0.015], [-0.455, 0.6, s * (0.15 + i * 0.024), 0.016, 0.014], [-0.475, 0.555, s * (0.15 + i * 0.024), 0.012, 0.012]], { k: 0.008 });
    b.tube('coat', [[0.24, 0.24, s * 0.2, 0.19, 0.11], [0.06, 0.24, s * 0.24, 0.14, 0.09]], { k: 0.05 });
    sole(b, [0.04, 0.055, s * 0.24], 0.3, { r: 0.056, toes: 5, splay: 0.04 * s });
  }
  eyes(b, H, [0.14, 0.045, 0.07], 0.024);
  // The stick, and the broad scaly tail laid flat behind.
  b.tube('stick', [[-0.44, 0.555, -0.42, 0.034, 0.034], [-0.44, 0.565, 0, 0.038, 0.038], [-0.45, 0.555, 0.46, 0.033, 0.033]], { k: 0.004, axis: [0, 1, 0] });
  b.loft('tail', Array.from({ length: 22 }, (_, i) => { const q = i / 21, w = (0.07 + 0.21 * ease(clamp(q * 2.2))) * Math.sqrt(1 - clamp((q - 0.7) / 0.302) ** 2) + 0.002, h = 0.03 + 0.05 * (1 - ease(clamp(q * 3))); return Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * TAU; return [0.42 + 0.66 * q, 0.1 + 0.16 * q * q + h * Math.sin(a) * (0.4 + 0.6 * Math.min(1, w / 0.1)), 0.06 + 0.24 * q + w * Math.cos(a) * 1.05]; }); }));
  return body;
}
export const mats = { coat: { color: '#6e4424', gloss: 0.18 }, pale: { color: '#94683f', gloss: 0.18 }, tail: { color: '#4d4242', gloss: 0.35 }, tooth: { color: '#e0b25a', gloss: 0.5 }, stick: { color: '#a5763f', gloss: 0.1 }, dark: { color: '#211816', gloss: 0.5 }, foot: { color: '#4a3528', gloss: 0.3 }, eye: { color: '#0d0907', gloss: 0.97 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'tooth' || name === 'foot') return name;
  if (name === 'stick') return ['stick', 1 + 0.15 * Math.sin(p[2] * 40)];
  if (name === 'nose') return 'dark';
  if (name === 'tail') { const q = Math.sin(p[0] * 75 + p[2] * 75) * Math.sin(p[0] * 75 - p[2] * 75); return ['tail', q > 0 ? 1.15 : 0.8]; }
  const h = 1 + 0.12 * hair(p[1] + 0.3 * p[0], p[0] + p[2]);
  if (name === 'muzzle') return ['pale', h];
  if (name === 'ear') return ['coat', 0.75];
  return ['coat', h * (p[0] + 0.5 * (p[1] - 0.5) < -0.14 ? 1.3 : 1)];
}
export const creature = { view: { from: [-5.2, 2.2, 7.0], to: [0.2, 0.57, 0.05], fov: 12.4, size: 1000 }, motion: { seconds: 2.4, frames: 26 }, still: 0, step: 0.055, fill: 0.24, build, mats, paint, base: 'coat', cell: 0.0082 };
