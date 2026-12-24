/** A smartphone. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.5, side: 1.5 }), ground = false;

export function build() {
  const m = new Laid(), app = ['#e0483a', '#f0a828', '#2fa860', '#2f8ae0', '#8a58d8', '#e06aa0', '#28b0b8', '#f0d040', '#6078e0', '#e87a30', '#48b048', '#d04a70'];
  m.move(at(0, 0, 0, -6), () => { m.part('phone', () => { m.ext({ pts: round(rect(-0.95, -1.9, 0.95, 1.9), 0.26), from: -0.12, to: 0.1, bevel: 0.05, mat: paint('#2a3242', 0.7) }); for (const y of [0.9, 0.5]) m.box({ x: [-0.99, -0.94], y: [y - 0.15, y + 0.15], z: [-0.06, 0.04], bevel: 0.01, mat: M.steel }); m.flat(round(rect(-0.84, -1.79, 0.84, 1.79), 0.2), 0.104, { color: '#173f8c', glow: 0.4, gloss: 0.4 }); });
    m.part('screen', () => { app.forEach((c, i) => m.flat(round(rect(-0.13, -0.13, 0.13, 0.13), 0.06).map(([x, y]) => [-0.5 + (i % 3) * 0.5 + x * 1.25, 1.1 - Math.floor(i / 3) * 0.55 + y * 1.25]), 0.108, { color: c, glow: 0.35, gloss: 0.2 })); m.flat(round(rect(-0.68, -1.6, 0.68, -1.08), 0.14), 0.106, { color: '#3a68b8', glow: 0.3, gloss: 0 }); m.flat(circle(0.18, 30, 0, -1.34), 0.11, { color: '#38c060', glow: 0.5, gloss: 0 }); m.flat(round(rect(-0.2, 1.55, 0.2, 1.66), 0.05), 0.108, paint('#10151f', 0.4)); }); });
  return m;
}
