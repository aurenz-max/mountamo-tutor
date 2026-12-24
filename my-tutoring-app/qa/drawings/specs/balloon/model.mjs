/** A shiny red balloon on a string, floating. Decimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';

export const view = { from: [-1.4, 0.6, 9.5], to: [0, -0.35, 0], fov: 27, size: 1000 }, ground = false;
const skinB = { color: '#c20d1f', gloss: 0.92 };

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, up = 0.12 * Math.sin(w), deg = 5 * Math.sin(w + 0.9), foot = [];
  m.move(at(0.08 * Math.sin(w + 0.4), 0.45 + up, 0, deg), () => {
    m.part('balloon', () => turned(m, smooth([[0.05, -1.36], [0.1, -1.3], [0.3, -1.1], [0.66, -0.68], [0.95, -0.15], [1.03, 0.3], [0.88, 0.78], [0.5, 1.09], [0.001, 1.19]], 50), { mat: skinB, tag: 'balloon' }));
    m.part('knot', () => { turned(m, smooth([[0.15, -1.56], [0.13, -1.53], [0.05, -1.42], [0.07, -1.36], [0.03, -1.32]], 14), { n: 28, k: (a, y) => 1 + (y < -1.48 ? 0.12 * Math.sin(5 * a) : 0), mat: skinB, over: 'balloon', tag: 'knot' }); });
    foot.push(m.point([0, -1.42, 0.05]));
  });
  m.part('string', () => m.hose({ pts: Array.from({ length: 25 }, (_, i) => { const s = i / 24, [x, y, z] = foot[0]; return [x * (1 - s) + 0.16 * Math.sin(5.5 * s - w) * s, y - (1.5 + up) * s, z]; }), r: 0.018, mat: paint('#dfe4ea', 0.2), over: ['knot', 'balloon'] }));
  return m;
}
export const motion = { seconds: 3.6, frames: 24, build, slip: 3 };

/** The light gas that lifts it, as dots. */
function inside(m) {
  const rnd = dice(3);
  m.move(at(0.08 * Math.sin(0.4), 0.45, 0, 5 * Math.sin(0.9)), () => m.part('helium', () => { for (let i = 0; i < 90; i++) { const y = 1 - (2 * (i + 0.5)) / 90, a = i * 2.39996, q = Math.sqrt(1 - y * y), k = 0.86 * Math.cbrt(0.12 + 0.88 * rnd()); m.ball({ at: [q * k * Math.cos(a) * (y < 0 ? 1 + 0.35 * y : 1), 0.12 + y * k * 1.05, q * k * Math.sin(a) * (y < 0 ? 1 + 0.35 * y : 1)], r: 0.045, mat: paint('#e8edf5', 0.5), noShadow: true }); } }));
}

export const views = {
  topics: ['a balloon', 'balloons', 'party balloon'],
  whole: { says: 'This balloon floats up if you let go.' },
  parts: {
    says: 'The knot keeps the gas in. The string stops it floating away.',
    shows: [
      { name: 'Balloon', hue: 'pink', of: ['balloon'], tells: 'It is thin, stretchy rubber.', at: [0.02, 0.61, -0.03] },
      { name: 'Knot', hue: 'amber', of: ['knot'], tells: 'It keeps the gas in.', at: [0.2, -1.07, 0.02] },
      { name: 'String', hue: 'cyan', of: ['string'], tells: 'It is for holding on.', at: [-0.13, -2.42, 0.1] },
    ],
  },
  inside: {
    says: 'Inside is helium, a gas much lighter than air. The heavier air all round pushes the balloon up.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [{ name: 'Helium', hue: 'cyan', of: ['helium'], tells: 'It is a gas lighter than air.', at: [0.09, 0.03, 0.07] }],
  },
};
