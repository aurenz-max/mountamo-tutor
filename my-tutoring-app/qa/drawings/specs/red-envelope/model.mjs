/** A red lucky-money envelope with a curved flap and a gold coin seal. Centimetres divided by three. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { arc, facing, Laid } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.4, side: 2, far: 10 }), ground = false;
const red = paint('#c0141f', 0.35), flap = paint('#d11a26', 0.4), gold = { color: '#e6b23a', metal: 0.6, gloss: 0.75 }, line = paint('#e6b23a', 0.4), dark = paint('#8f0c15', 0.3);

export function build() {
  const m = new Laid();
  m.move(at(0, 0, 0, -7), () => {
    m.part('envelope', () => { m.ext({ pts: round(rect(-1.12, -1.75, 1.12, 1.75), 0.1), from: -0.06, to: 0.05, bevel: 0.03, mat: red }); m.lines([[[-0.98, 1.2], [-0.98, -1.61], [0.98, -1.61], [0.98, 1.2]]], 0.05, 0.035, line);
      // A flower with five petals, and clouds in the lower corners.
      for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + (i * 6.2832) / 5; m.marks([Array.from({ length: 18 }, (_, k) => { const b = (k / 18) * 6.2832, u = 0.4 + 0.27 * Math.cos(b), v = 0.23 * Math.sin(b); return [u * Math.cos(a) - v * Math.sin(a), -0.72 + u * Math.sin(a) + v * Math.cos(a)]; })], 0.05, line); } m.marks([circle(0.14, 24, 0, -0.72)], 0.05, red); });
    m.part('flap', () => { m.ext({ pts: [[-1.12, 1.74], ...arc(0, 1.35, 1.12, 180, 360, 30, 0.95), [1.12, 1.74]], from: 0.05, to: 0.1, bevel: 0.025, mat: flap, crease: 50 }); });
    m.part('seal', () => { m.ext({ pts: circle(0.4, 48, 0, 0.45), from: 0.1, to: 0.17, bevel: 0.03, mat: gold, crease: 60 }); m.marks([rect(-0.12, 0.33, 0.12, 0.57)], 0.17, dark); m.lines([circle(0.31, 40, 0, 0.45).concat([[0.31, 0.45]])], 0.17, 0.025, paint('#8a5a10', 0.3)); });
  });
  return m;
}
