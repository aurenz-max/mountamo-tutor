/** A candle on a small brass plate. Centimetres divided by three. */
import { Model, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 3.2, 8.4], to: [0, 1.25, 0], fov: 23, size: 850 };
const wax = { color: '#dcd2b8', gloss: 0.4 }, brass = paint('#c98f1a', 0.8);

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, R = 0.44, T = 1.75;
  m.part('dish', () => { turned(m, smooth([[0.001, 0.02], [0.7, 0], [0.84, 0.05], [0.94, 0.12], [0.92, 0.15], [0.8, 0.1], [0.7, 0.07], [0.001, 0.07]], 40), { n: 72, mat: brass, tag: 'dish' }); });
  m.part('candle', () => { turned(m, smooth([[R, 0.06], [R, 0.9], [R, T - 0.08], [R - 0.03, T], [0.34, T - 0.02], [0.18, T - 0.06], [0.001, T - 0.07]], 40), { n: 60, k: (a, y) => 1 + (y > 1.5 ? 0.02 * Math.sin(3 * a) : 0), mat: { ...wax, glow: 0.05, skin: ([, y]) => mix(linear('#dcd2b8'), linear('#f4d79a'), (y - 1.1) * 0.9) }, over: 'dish', tag: 'wax' }); for (const [a, y, l] of [[100, T - 0.04, 0.62], [62, T - 0.05, 0.36], [140, T - 0.04, 0.44]]) { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); tube(m, [[(R - 0.02) * c, y, (R - 0.02) * s], [(R + 0.02) * c, y - 0.1, (R + 0.02) * s], [(R + 0.02) * c, y - l, (R + 0.02) * s]], (u) => 0.05 + 0.025 * u, wax, { n: 14, over: ['wax'], tag: 'drip' }); } });
  m.part('wick', () => m.hose({ pts: [[0, T - 0.08, 0], [0.01, T + 0.08, 0], [0.04, T + 0.2, 0]], r: 0.022, mat: paint('#2a1c14', 0), over: 'wax', tag: 'wick' }));
  // Three flames, one inside the other, lean and stretch together.
  m.part('flame', () => { const lean = 0.09 * Math.sin(w) + 0.04 * Math.sin(2 * w + 1), tall = 1 + 0.07 * Math.sin(2 * w) + 0.03 * Math.sin(3 * w + 2); [[1, '#f08a12', 0], [0.72, '#ffc63a', 0.03], [0.4, '#fff3c0', 0.05]].forEach(([k, color, up], i) => { const line = smooth([[0.001, 0], [0.14, 0.05], [0.21, 0.22], [0.16, 0.48], [0.07, 0.72], [0.001, 0.9]], 20); mesh(m, line.map(([r, y]) => Array.from({ length: 24 }, (_, j) => { const a = (j / 24) * 2 * Math.PI, h = y * k * tall; return [0.03 + r * k * Math.cos(a) + lean * (h / 0.9) ** 2, T + 0.08 + up + h, r * k * Math.sin(a)]; })), { mat: { color, glow: 1, gloss: 0 }, over: ['wick', 'wax', ...(i ? [`f${i - 1}`] : [])], tag: `f${i}`, noShadow: true }); }); });
  return m;
}
export const motion = { seconds: 2, frames: 16, build, slip: 4 };

/** The wick runs down through all the wax, and drinks from the melted pool at the top. */
function inside(m) {
  const T = 1.75;
  m.part('pool', () => turned(m, [[0.001, T - 0.2], [0.24, T - 0.17], [0.34, T - 0.06], [0.001, T - 0.05]], { n: 44, mat: wax, tag: 'pool' }));
  m.part('wick', () => m.hose({ pts: [[0, 0.1, 0], [0, 0.9, 0], [0, T - 0.2, 0]], r: 0.022, mat: paint('#2a1c14', 0) }));
}

export const views = {
  topics: ['a candle', 'candles', 'candle flame'],
  whole: { says: 'A candle burns slowly and gives light.' },
  parts: {
    says: 'The flame sits on the wick. The wax gets shorter as it burns.',
    shows: [
      { name: 'Flame', hue: 'orange', of: ['flame'], tells: 'It is hot and bright.', at: [-0.03, 1.88, 0.05] },
      { name: 'Wick', hue: 'pink', of: ['wick'], tells: 'It is the string that burns.', at: [0, 1.72, 0.02] },
      { name: 'Wax', hue: 'blue', of: ['candle'], tells: 'It melts and feeds the flame.', at: [-0.09, 0.52, 0.49] },
      { name: 'Dish', hue: 'amber', of: ['dish'], tells: 'It catches the drips.', at: [0.67, 0.09, 0.12] },
    ],
  },
  inside: {
    says: 'The flame melts the wax. The wick soaks it up, and the wax burns.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Flame', hue: 'orange', of: ['flame'], tells: 'It melts the wax below it.', at: [-0.03, 1.88, 0.05] },
      { name: 'Melted wax', hue: 'cyan', of: ['pool'], tells: 'It climbs up the wick.', at: [0.08, 1.64, 0.01] },
      { name: 'Wick', hue: 'pink', of: ['wick'], tells: 'It runs right through the candle.', at: [-0.05, 0.2, 0.25] },
    ],
  },
};
