/** A Bengal tiger walking to the left. About life size, 1 m at the shoulder. */
import { Body, hair } from '../../kit/flesh.mjs';
import { clamp, ease } from '../../kit/legs.mjs';
import { bigCat, catEye } from '../lion/model.mjs';

export function build(t = 0) {
  const b = new Body(), { H } = bigCat(b, t, { poll: [-0.99, 1.14], tuft: false });
  for (const s of [1, -1]) b.tube('ruff', [[-0.02, 0.03, s * 0.12, 0.09, 0.055], [-0.0, -0.09, s * 0.13, 0.1, 0.05], [0.06, -0.17, s * 0.09, 0.055, 0.05]].map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.05, steps: 6 });
  return b;
}

export const mats = { coat: { color: '#a3591c', gloss: 0.22 }, white: { color: '#c9bca6', gloss: 0.2 }, pink: { color: '#8f5f54', gloss: 0.45 }, dark: { color: '#15100d', gloss: 0.9 }, iris: { color: '#a98a2a', gloss: 0.95 }, whisker: { color: '#e8e4dc', gloss: 0.2 }, claw: { color: '#3a2c22', gloss: 0.4 } };
/** How dark a stripe is at `v`; `wide` runs from 0 (none) to about 0.4. */
const band = (v, wide) => (wide <= 0.01 ? 0 : ease(clamp((Math.sin(v) - 1 + 3 * wide) / 0.28)));
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') return catEye(p, body);
  if (name === 'whisker') return name;
  if (name.endsWith('claw')) return 'claw';
  if (name === 'nose') return 'pink';
  if (name === 'lip') return ['dark', 0.8];
  const y = p[1] - body.dy, z = Math.abs(p[2]), h = 1 + 0.055 * hair(p[0] + 0.4 * y, y + 0.5 * p[2]);
  const put = (mat, dark) => [mat, h * (1 - 0.88 * dark)];
  if (name === 'chin' || name === 'pad') return ['white', h];
  if (name === 'ear') return up > 0.35 && u < 0.88 ? ['white', 0.6] : u > 0.3 ? ['dark', 1.2] : ['coat', 0.8];
  if (name === 'tail') return put('coat', Math.max(band(u * 52, 0.32), u > 0.93 ? 1 : 0));
  if (name === 'head' || name === 'ruff') {
    const e = body.eyes.find((q) => q.at[2] * p[2] > 0) ?? body.eyes[0], dx = p[0] - e.at[0], dyy = p[1] - e.at[1], d = Math.hypot(dx, dyy * 1.2), brow = ease(clamp((dyy - 0.03) / 0.04)) * ease(clamp((dx + 0.03) / 0.05));
    const white = (d < 0.05 && dyy > -0.01) || (dyy < -0.05 + 0.012 * Math.sin(dx * 90) - 0.25 * Math.max(0, dx - 0.02) && dx > -0.09 && dyy > -0.4) || (name === 'ruff' && dyy < -0.02);
    const cheek = band(d * 62 + 2.2 * Math.sin(dyy * 9), 0.24) * ease(clamp((dx - 0.05) / 0.05));
    return put(white ? 'white' : 'coat', Math.max(cheek * (1 - brow), brow * band(dx * 58 + z * 20, 0.24) * clamp(z / 0.012)));
  }
  const wave = 1.1 * Math.sin(6.5 * y + 4 * p[0]) + 0.6 * Math.sin(17 * y + 8 * p[0]) + 0.4 * Math.sin(p[0] * 7), fork = 0.5 + 0.5 * Math.sin(y * 21 + p[0] * 11 + 2 * Math.sin(p[0] * 13));
  const inner = /foreleg|knee|gaskin|hock|cord|cannon|tendon|fetlock|pastern|paw/.test(name), low = /trunk|neck/.test(name) ? y < 0.76 + 0.02 * Math.sin(p[0] * 40) : false;
  if (inner) return put('coat', /gaskin|hock|cord/.test(name) ? band(y * 44 + p[0] * 9, 0.2 * ease(clamp((0.45 - y) / 0.05))) : name.includes('foreleg') ? band(y * 40, 0.12) : 0);
  return put(low ? 'white' : 'coat', band(p[0] * 34 + wave, (0.12 + 0.2 * fork) * ease(clamp((y - 0.6) / 0.14))));
}
export const creature = { view: { from: [-5.6, 2.0, 7.6], to: [0.1, 0.72, 0], fov: 17.5, size: 1000 }, motion: { seconds: 1.2, frames: 20 }, still: 0.36, step: 0.055, fill: 0.22, build, mats, paint, base: 'coat', cell: 0.0098 };
export { views } from './views.mjs';
