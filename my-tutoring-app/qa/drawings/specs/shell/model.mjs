/** A scallop shell. Centimetres. */
import { Model, rad, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 3.6, 8], to: [0, 0.98, 0], fov: 22, size: 900 };
const cream = linear('#d9b99a'), pink = linear('#c4604e'), deep = linear('#9d3f38');

export function build() {
  const m = new Model(), K = 11, spread = rad(74);
  const on = (a, u) => { const ridge = Math.cos((a / spread) * K * Math.PI), r = 1.75 * u * (1 - 0.1 * (a / spread) ** 2) * (1 + 0.028 * ridge * u), dome = 0.62 * Math.sin(Math.PI * Math.min(1, 0.06 + 0.5 * u ** 0.75)) * (1 - 0.62 * Math.max(0, u - 0.35) ** 1.3) * (1 - 0.42 * (a / spread) ** 2); return [r * Math.sin(a), 0.22 + r * Math.cos(a), dome + 0.06 * ridge * u ** 0.6]; };
  m.move(turnX(-14), () => {
    m.part('hinge', () => m.ext({ pts: [[-0.52, 0.02], [0.52, 0.02], [0.46, 0.3], [0.2, 0.5], [-0.2, 0.5], [-0.46, 0.3]], from: 0, to: 0.12, bevel: 0.05, mat: paint('#c98a70', 0.3), tag: 'hinge' }));
    m.part('shell', () => mesh(m, Array.from({ length: 40 }, (_, i) => Array.from({ length: 133 }, (_, j) => on(-spread + (j / 132) * 2 * spread, 0.02 + (i / 39) * 0.98))), { mat: { color: '#c4604e', gloss: 0.35, skin: ([x, y]) => { const r = Math.hypot(x, y - 0.2) / 1.75; return mix(mix(cream, pink, 0.5 + 0.5 * Math.sin(r * 21)), deep, (0.28 - r) * 2.5); } }, ring: false, over: 'hinge', tag: 'shell' }));
  });
  return m;
}
export { views } from './views.mjs';
