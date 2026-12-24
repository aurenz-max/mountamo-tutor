/** A diamond kite with a tail of bows, flying. Decimetres times three. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, -0.6, 9], to: [0, -0.7, 0], fov: 30, size: 1000 }, ground = false;
const cloth = [paint('#b50d1f', 0.1), paint('#d98e04', 0.1)], stick = paint('#8a5a2c', 0.3), line = paint('#e5e7eb', 0.2);
const T = [0, 1.35], L = [-0.95, 0.42], R = [0.95, 0.42], B = [0, -1.3], C = [0, 0.42];

export function build(t = 0) {
  const m = new Model(), w = 2 * Math.PI * t, roll = -10 + 6 * Math.sin(w), lift = 0.07 * Math.sin(w + 1);
  // The sail is bowed: its side corners lie back, and the wind fills each panel.
  const deep = ([x, y]) => -0.28 * Math.abs(x) ** 1.6;
  const foot = [], held = [];
  m.move(at(0, lift, 0, roll), () => {
    m.part('sail', () => [[T, L], [T, R], [B, L], [B, R]].forEach(([a, b], i) => {
      const n = 10, grid = Array.from({ length: n + 1 }, (_, p) => Array.from({ length: n + 1 }, (_, q) => { const u = p / n, v = (q / n) * (1 - u), x = C[0] + (a[0] - C[0]) * u + (b[0] - C[0]) * v, y = C[1] + (a[1] - C[1]) * u + (b[1] - C[1]) * v; return [x, y, deep([x, y]) - 0.5 * u * v]; }));
      mesh(m, grid, { mat: cloth[[1, 0, 0, 1][i]], ring: false, tag: 'sail' });
    }));
    m.part('sticks', () => { const o = { over: 'sail' }; m.hose({ pts: [[0, 1.38, 0.02], [0, 0, 0.02], [0, -1.33, 0.02]], r: 0.022, mat: stick, ...o }); m.hose({ pts: smooth([[-0.98, 0.42, -0.25], [-0.5, 0.42, -0.07], [0, 0.42, 0.03], [0.5, 0.42, -0.07], [0.98, 0.42, -0.25]], 8), r: 0.022, mat: stick, ...o }); });
    foot.push(m.point([0, -1.3, 0])); held.push(m.point([0, 0.3, 0.06]));
  });
  // The tail hangs down and waves; each wave travels to its end.
  const at2 = (s) => [foot[0][0] + 0.3 * s + 0.24 * s ** 0.7 * Math.sin(w - 7 * s), foot[0][1] - 1.75 * s, 0.1 * s * Math.cos(w - 6 * s)];
  m.part('tail', () => {
    m.hose({ pts: Array.from({ length: 21 }, (_, i) => at2(i / 20)), r: 0.02, mat: line, tag: 'tail' });
    [0.3, 0.6, 0.9].forEach((s, i) => {
      const a = at2(s), b = at2(s + 0.02), deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 90;
      m.move(at(...a, deg), () => { for (const k of [-1, 1]) m.ext({ pts: [[0, -0.025], [k * 0.19, -0.1], [k * 0.19, 0.1], [0, 0.025]], from: -0.015, to: 0.015, mat: cloth[i % 2], over: 'tail', tag: `bow${i}` }); m.ball({ at: [0, 0, 0.02], r: 0.04, mat: cloth[i % 2], over: `bow${i}` }); });
    });
  });
  // The string runs from the middle of the sail down to the hand that holds it, out of the picture.
  m.part('string', () => m.hose({ pts: smooth([[...held[0]], [held[0][0] - 0.75, held[0][1] - 1.35, 0.9], [held[0][0] - 1.35, held[0][1] - 3.0, 1.6]], 10), r: 0.011, mat: line, over: ['sail', 'tail'] }));
  return m;
}
export const motion = { seconds: 3, frames: 30, build };

export const views = {
  topics: ['a kite', 'kites', 'kite fly', 'kite flies'],
  whole: { says: 'A kite flies when the wind pushes it.' },
  parts: {
    says: 'The wind pushes the sail up. The string stops it blowing away.',
    shows: [
      { name: 'Sail', hue: 'blue', of: ['sail'], tells: 'It catches the wind.', at: [-0.37, 0.19, -0.15] },
      { name: 'Sticks', hue: 'amber', of: ['sticks'], tells: 'They hold the sail flat.', at: [0.09, 0.48, -0.04] },
      { name: 'Tail', hue: 'pink', of: ['tail'], tells: 'It keeps the kite steady.', at: [-0.05, -2.73, 0.01] },
      { name: 'String', hue: 'cyan', of: ['string'], tells: 'It is held by the person flying it.', at: [-0.7, -1, 0.9] },
    ],
  },
};
