/** A city in the evening. */
import { circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { building } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.5, { up: 0.6, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), far = paint('#8a4a5e', 0.1), near = ['#4d3a63', '#5b3f58', '#3f3560'].map(c => paint(c, 0.15));
  m.part('sky', () => { const o = round(rect(-2.1, 0, 2.1, 3.3), 0.35); m.ext({ pts: o, from: -0.5, to: -0.4, bevel: 0.03, mat: { color: '#c4562a', gloss: 0.05, glow: 0.1 } }); for (const [y0, y1, c] of [[0, 1.35, '#f0a02c'], [1.35, 1.95, '#e8812a'], [1.95, 2.5, '#d9623a']]) m.flat(rect(-2.08, Math.max(0.3, y0), 2.08, y1), -0.395, { color: c, glow: 0.12, gloss: 0 }); });
  m.part('sun', () => m.ext({ pts: circle(0.78, 60, 0.15, 1.45), from: -0.39, to: -0.35, mat: { color: '#ffc23a', glow: 0.9, gloss: 0 }, crease: 60 }));
  m.part('buildings', () => { const lit = (i) => i % 3 === 0; for (const [x, w, h] of [[-1.75, 0.5, 1.5], [-1.0, 0.45, 1.25], [0.75, 0.5, 1.2], [1.4, 0.5, 1.7]]) building(m, { x: [x, x + w], y: [0.02, h], z: [-0.3, -0.05], mat: far, glass: paint('#6d3a50'), rows: 5, cols: 3, side: 1, lit: (i) => i % 4 === 1 }); [[-2.05, 0.75, 1.0], [-1.2, 0.7, 2.0], [-0.4, 0.75, 0.95], [0.45, 0.62, 1.55], [1.2, 0.85, 1.1]].forEach(([x, w, h], i) => building(m, { x: [x, x + w], y: [0, h], z: [0, 0.5], mat: near[i % 3], glass: paint('#2c2748'), rows: Math.round(h * 4), cols: 3, side: 2, lit: (k) => lit(k + i) })); });
  return m;
}
