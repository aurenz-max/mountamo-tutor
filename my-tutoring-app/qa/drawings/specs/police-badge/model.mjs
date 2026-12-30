/** A police officer's badge: a gold shield with a ring and a star. Centimetres divided by two. */
import { circle, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { arc, facing, Laid, starOf } from '../../kit/laid.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = facing(-0.05, { up: 1.5, side: 2.2, far: 9 }), ground = false;
const gold = { color: '#e0a62c', metal: 0.75, gloss: 0.78 }, bright = { color: '#f2c65a', metal: 0.75, gloss: 0.9 }, blue = paint('#17439a', 0.8);

export function build() {
  const m = new Laid();
  const half = smooth([[0, 1.72], [0.34, 1.36], [0.72, 1.42], [1.02, 1.6], [1.34, 1.2], [1.26, 0.82], [1.38, 0.3], [1.28, -0.35], [0.92, -1.0], [0.42, -1.42], [0, -1.7]], 60), shield = (k) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])].map(([x, y]) => [x * k, y * k]);
  m.part('shield', () => { m.ext({ pts: shield(1), from: -0.14, to: 0.06, bevel: 0.09, mat: gold, crease: 50 }); m.ext({ pts: shield(0.86), from: 0.06, to: 0.11, bevel: 0.04, mat: bright, crease: 50 }); });
  m.part('ring', () => { m.ext({ pts: circle(0.86, 72), from: 0.11, to: 0.18, bevel: 0.03, mat: gold, crease: 60 }); m.marks([circle(0.76, 64)], 0.18, blue); });
  m.part('star', () => { m.ext({ pts: starOf(0, 0, 0.7, { inner: 0.44 }), from: 0.18, to: 0.3, bevel: 0.07, mat: bright }); });
  m.part('leaves', () => { for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = ((-62 + i * 22) * Math.PI) / 180, x = s * 1.03 * Math.cos(a), y = 1.03 * Math.sin(a) - 0.02, t = Math.atan2(Math.cos(a), -s * Math.sin(a)) + s * 0.5; m.marks([[0, 0.25, 0.5, 0.75, 1, 0.75, 0.5, 0.25].map((u, k) => { const w = (k > 4 ? -1 : 1) * 0.055 * Math.sin(Math.PI * u); return [x + Math.cos(t) * (u - 0.5) * 0.26 - Math.sin(t) * w, y + Math.sin(t) * (u - 0.5) * 0.26 + Math.cos(t) * w]; })], 0.11, paint('#8a5a10', 0.3), m.solids.find(q => q.part === 'shield' && q.mat === bright)); } });
  return m;
}
