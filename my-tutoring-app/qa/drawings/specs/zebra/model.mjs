/** A plains zebra walking to the left. It is built on the horse's body, with a stiff upright mane and a tufted tail. */
import { TAU, clamp, ease } from '../../kit/legs.mjs';
import { LEGS, build as horse } from '../horse/model.mjs';

const WALK = { rise: (t) => 0.014 * Math.cos(2 * TAU * (t + 0.1)), nod: (t) => Math.cos(2 * TAU * (t - 0.06)), pitch: () => 0, reach: () => 0.12, wind: 0, legs: LEGS, bare: true };
export function build(t = 0) {
  const b = horse(t, WALK), { poll, mid, up } = b;
  b.tube('mane', [[poll[0] - 0.05, poll[1] + 0.05, 0, 0.05, 0.02], [poll[0] + 0.05, poll[1] + 0.05, 0, 0.09, 0.022], [mid[0] + 0.14, mid[1] + 0.17, 0, 0.1, 0.024], [-0.66, 1.72 + up(-0.66), 0, 0.09, 0.024], [-0.44, 1.585 + up(-0.44), 0, 0.045, 0.02]], { k: 0.012, steps: 9 });
  const s1 = 0.05 * Math.sin(TAU * t - 0.6), s2 = 0.11 * Math.sin(TAU * t - 1.7);
  b.tube('tail', [[0.84, 1.42 + up(0.84), 0, 0.045, 0.045], [0.95, 1.35 + up(0.95), s1 * 0.2, 0.036, 0.036], [1.0, 1.12, s1 * 0.8, 0.028, 0.028], [1.0, 0.92, s1 + s2 * 0.4, 0.026, 0.026]], { k: 0.04, steps: 7 });
  for (let i = 0; i < 16; i++) { const a = i * 2.4, k = 0.012 + 0.0014 * i, z = s1 + s2 * 0.4; b.lock('brush', [[1.0 + Math.cos(a) * k * 0.5, 0.97, z + Math.sin(a) * k * 0.5], [1.0 + Math.cos(a) * k * 1.7, 0.78, z + s2 * 0.3 + Math.sin(a) * k * 1.7], [0.99 + Math.cos(a) * k, 0.5 + 0.012 * (i % 5), z + s2 * 0.7 + Math.sin(a) * k]], 0.02, { flat: 0.6, n: 9, face: [0.2, 0, 1], tip: 0.08 }); }
  return b;
}

export const mats = { coat: { color: '#c9c3b8', gloss: 0.24 }, dark: { color: '#1b1819', gloss: 0.3 }, hoof: { color: '#3a3430', gloss: 0.45 }, eye: { color: '#120b08', gloss: 0.93 } };
/** Counts stripes along the body: round the trunk, across the neck, and turning flat over the rump and down the legs. */
function stripes(name, u, p, y) {
  const x = p[0], K = 44;
  if (/foreleg|knee|gaskin|hock|cord|cannon|tendon|fetlock|pastern/.test(name)) return y * 62 + x * 6;
  const body = -x * K + 1.1 * Math.sin(y * 5 + 1) + 0.5 * Math.sin(y * 13 + x * 5), neck = (-0.74 * x + 0.67 * y) * K * 1.12 - 27.6 + 0.5 * Math.sin((x + y) * 9), rump = (y * 0.92 - x * 0.28) * K * 0.82 - 46 + 0.6 * Math.sin(x * 9);
  const a = ease(clamp((-0.3 - x) / 0.34)) * ease(clamp((y - 1.02) / 0.3)), r = ease(clamp((x - 0.16 - 0.35 * (y - 1.1)) / 0.4));
  return body * (1 - a) * (1 - r) + neck * a + rump * r * (1 - a);
}
const dark = (v, w = 0) => ease(clamp((Math.sin(v) + w) / 0.42 + 0.5));
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return 'eye';
  if (name === 'brush') return 'dark';
  if (name.endsWith('hoof')) return ['hoof', 0.85 + 0.2 * u];
  const y = p[1] - body.up(p[0]), ink = (d) => ['coat', 1 - 0.93 * d];
  if (name === 'ear') return ink(Math.max(ease(clamp((u - 0.72) / 0.1)), dark(u * 19 + 1, -0.35)));
  if (name === 'muzzle' || name === 'nose' || name === 'mouth' || name === 'nostril') return ['dark', name === 'nostril' ? 0.3 : 1.15];
  if (/head|brow|lid|cheek|jaw/.test(name)) { // narrow stripes run down the face to a black muzzle
    const o = body.poll, dx = -(p[0] - o[0]), dy = p[1] - o[1], a = (50 * Math.PI) / 180, f = dx * Math.cos(a) - dy * Math.sin(a), h = dx * Math.sin(a) + dy * Math.cos(a), e = Math.min(...body.eyes.map((q) => Math.hypot(p[0] - q.at[0], p[1] - q.at[1])));
    return ink(Math.max(ease(clamp((f - 0.4) / 0.07)), dark(h * 78 + f * (26 - 60 * f) + 1.5, -0.05) * clamp((0.46 - f) / 0.05), 1 - ease(clamp((e - 0.026) / 0.014))));
  }
  if (name === 'tail') return ink(dark(u * 34, -0.1));
  if (name === 'mane') return ink(Math.max(dark(stripes('neck', u, p, y)), 0.15 + 0.12 * Math.sin((p[0] + p[1]) * 260)));
  const belly = /trunk/.test(name) ? ease(clamp((0.93 - y) / 0.06)) : 0;
  return ink(dark(stripes(name, u, p, y)) * (1 - belly));
}
export const creature = { view: { from: [-4.6, 2.35, 9.2], to: [-0.13, 1.03, 0], fov: 17.5, size: 1000 }, motion: { seconds: 1.15, frames: 20 }, still: 0.36, step: 0.06, build, mats, paint, base: 'coat', cell: 0.0104 };
export { views } from './views.mjs';
