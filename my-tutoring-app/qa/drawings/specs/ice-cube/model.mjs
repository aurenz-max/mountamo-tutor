/** One cube of ice, starting to melt. Centimetres times three. */
import { circle } from '../../kit/solids.mjs';
import { paint, crystal } from '../../kit/materials.mjs';
import { dice } from '../../kit/parts.mjs';
import { Laid, ellipse } from '../../kit/laid.mjs';

export const view = { from: [-3.4, 4.2, 7.4], to: [0, 0.9, 0], fov: 24, size: 850 };

export function build() {
  const m = new Laid(), ice = crystal('#8fdcff'), rnd = dice(9), S = 0.95, white = { color: '#ffffff', glow: 0.6, gloss: 0 };
  m.part('water', () => m.ext({ pts: ellipse(0.05, 0, 1.75, 1.45, 60).map(([x, y]) => { const a = Math.atan2(y, x), k = 1 + 0.07 * Math.sin(3 * a) + 0.04 * Math.sin(5 * a + 1); return [x * k, y * k]; }), axis: 'y', from: 0, to: 0.04, bevel: 0.015, mat: { color: '#2b88bd', gloss: 0.9 }, crease: 80 }));
  m.part('ice', () => {
    m.box({ x: [-S, S], y: [0.04, 2 * S], z: [-S, S], r: 0.2, bevel: 0.17, mat: ice });
    for (let i = 0; i < 14; i++) m.paint({ p: circle(0.025 + 0.02 * (i % 4), 14, -0.6 + rnd() * 1.2, 0.4 + rnd() * 1.1).map(q => [...q, S]), n: [0, 0, 1], mat: paint('#ffffff', 0.4), opacity: 0.5 });
    m.lines([[[-0.62, 0.95], [-0.62, 1.6], [-0.2, 1.6]]], S, 0.09, white); m.lines([[[0.35, 0.35], [0.62, 0.62]], [[0.1, 0.32], [0.3, 0.52]]], S, 0.05, white);
  });
  return m;
}
