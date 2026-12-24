/** A water lily. */
import { rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { blade } from '../../kit/everyday.mjs';
import { Laid, arc } from '../../kit/laid.mjs';

export const view = { from: [-1.6, 4, 9], to: [0, 0.6, 0], fov: 24, size: 900 }, ground = false;

export function build() {
  const m = new Laid(), a = linear('#e9a9c4'), b = linear('#c63a78');
  m.part('pad', () => { m.ext({ pts: [[0.25, -0.7], ...arc(0, 0, 2.0, -62, 262, 60, 1.75)], axis: 'y', from: -0.06, to: 0.02, bevel: 0.03, mat: paint('#2e7d3a', 0.5), crease: 60 }); for (let i = 0; i < 11; i++) { const q = rad(-45 + i * 29); m.paint({ p: [[0.4 * Math.cos(q), 0.02, -0.4 * Math.sin(q)], [1.75 * Math.cos(q), 0.02, -1.5 * Math.sin(q)]], n: [0, 1, 0], mat: paint('#7cc06a'), width: 0.025, opacity: 0.8 }); } });
  const skin = { color: '#d9739f', gloss: 0.25, skin: ([x, y, z]) => mix(b, a, Math.hypot(x, z) * 0.35 + y * 0.45) };
  m.part('petals', () => { const all = []; for (const [n, o, R, H, w] of [[10, 0, 1.55, 0.55, 0.36], [9, 20, 1.25, 1.0, 0.34], [8, 0, 0.85, 1.32, 0.3], [6, 25, 0.42, 1.45, 0.24]]) for (let i = 0; i < n; i++) all.push([o + (i * 360) / n, R, H, w]);
    all.sort((p, q) => Math.sin(rad(p[0])) * p[1] - Math.sin(rad(q[0])) * q[1]);
    for (const [d, R, H, w] of all) blade(m, [0, 0.06, 0], d, { out: t => R * Math.sin(t * 1.5) , rise: t => H * t ** 1.5, wide: t => w * Math.max(0.03, Math.sin(Math.PI * Math.min(0.99, t ** 0.75 + 0.01))) ** 0.75, cup: 0.7, mat: skin }); });
  return m;
}
