/** A yellow rubber rain boot. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.8, 4.6, 7.9], to: [-0.2, 1.12, 0], fov: 22, size: 850 };
const rubber = { color: '#d9a406', gloss: 0.7 }, sole = paint('#3a2a1c', 0.2), band = paint('#b8101f', 0.55);

export function build() {
  const m = new Model(), N = 72;
  // Each level is one outline: round at the leg, then longer towards the toe lower down. [height, heel, toe, half width]
  const S = smooth([[0.14, 0.68, -1.4, 0.46], [0.3, 0.7, -1.43, 0.48], [0.48, 0.69, -1.36, 0.47], [0.64, 0.67, -1.1, 0.45], [0.76, 0.66, -0.74, 0.43], [0.9, 0.66, -0.4, 0.42], [1.08, 0.68, -0.2, 0.42], [1.35, 0.73, -0.12, 0.43], [1.8, 0.79, -0.13, 0.46], [2.35, 0.86, -0.18, 0.5]], 60);
  const ring = ([y, b, f, w], k = 1) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, c = Math.cos(a), mid = Math.max(b - 0.5, (b + f) / 2), r = c > 0 ? b - mid : mid - f; return [mid + r * k * Math.sign(c) * Math.abs(c) ** 0.92, y, w * k * Math.sin(a)]; });
  m.part('inside', () => mesh(m, [59, 50, 40].map(i => ring(S[i], 0.93)), { mat: paint('#5d4404', 0.1), flip: true, both: true, tag: 'inside' }));
  m.part('sole', () => { const foot = ring([0, 0.76, -1.5, 0.52]).map(([x, , z]) => [x, -z]).reverse(); m.ext({ pts: foot, axis: 'y', from: 0.06, to: 0.18, bevel: 0.02, mat: sole, tag: 'sole' }); m.ext({ pts: foot.filter(([x]) => x > 0.16), axis: 'y', from: 0, to: 0.07, mat: sole, tag: 'heel' }); });
  m.part('boot', () => mesh(m, S.map(s => ring(s)), { mat: rubber, over: ['inside', 'sole', 'heel'], tag: 'boot' }));
  const o = ['boot', 'inside', 'sole', 'heel'];
  m.part('rim', () => tube(m, ring(S[59]), 0.045, band, { n: 12, loop: true, up: [0, 1, 0], over: o }));
  m.part('stripe', () => mesh(m, [50, 51, 52, 53].map(i => ring(S[i], 1.012)), { mat: band, over: o, noShadow: true }));
  return m;
}

export const views = {
  topics: ['a boot', 'boots', 'rain boot', 'rain boots'],
  whole: { says: 'A rain boot keeps your foot dry in puddles.' },
  parts: {
    says: 'Pull it on by the top. The rubber keeps the water out.',
    shows: [
      { name: 'Top', hue: 'pink', of: ['rim'], tells: 'It is where your foot goes in.', at: [0.75, 2.22, 0.17] },
      { name: 'Stripe', hue: 'cyan', of: ['stripe'], tells: 'It is just for looks.', at: [0.36, 1.52, 0.07] },
      { name: 'Rubber', hue: 'amber', of: ['boot'], tells: 'It keeps the water out.', at: [0.03, 0.61, 0.13] },
      { name: 'Heel', hue: 'purple', of: [(s) => s.tag === 'heel'], tells: 'It is a bit higher at the back.', at: [0.47, -0.24, 0.09] },
      { name: 'Sole', hue: 'blue', of: ['sole'], tells: 'It grips the wet ground.', at: [-1.39, -0.09, -0.31] },
    ],
  },
};
