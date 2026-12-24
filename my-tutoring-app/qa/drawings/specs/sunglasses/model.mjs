/** Red sunglasses. Decimetres times two. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.6, 4.0, 7.4], to: [0.02, 0.42, -0.35], fov: 24, size: 950 };
const red = paint('#c4141e', 0.8), glass = { color: '#1b2430', gloss: 0.9, skin: ([, y]) => mix(linear('#c0641c'), linear('#120c1c'), (y - 0.02) * 1.5) }, shine = { color: '#7fa4c4', glow: 0.35, gloss: 0 };

export function build() {
  const m = new Model(), C = 0.82, lens = (s) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * 2 * Math.PI, c = Math.cos(a), e = Math.sin(a), y = 0.47 * Math.sign(e) * Math.abs(e) ** 0.7; return [s * (C + 0.62 * Math.sign(c) * Math.abs(c) ** 0.7 * (1 + 0.28 * y) + 0.05 * y), 0.44 + y]; }), bend = ([x, y], d = 0) => [x, y, -0.09 * x * x + d];
  // The arms lie folded out behind.
  m.part('arms', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 1.5, 0.74, -0.2], [s * 1.5, 0.7, -0.7], [s * 1.44, 0.58, -1.7], [s * 1.4, 0.4, -2.15], [s * 1.38, 0.12, -2.4]], 30), 0.07, red, { n: 18, up: [0, 1, 0], flat: 0.7, tag: 'arm' }); });
  m.part('lenses', () => { for (const s of [-1, 1]) { const p = lens(s), c = [s * C, 0.44]; mesh(m, Array.from({ length: 10 }, (_, i) => p.map(([x, y]) => { const k = Math.max(0.002, i / 9); return bend([c[0] + (x - c[0]) * k, c[1] + (y - c[1]) * k], 0.05 * (1 - k * k)); })), { mat: glass, both: true, over: 'arm', tag: 'glass' }); const bar = (a, w) => { const q = [[a, 0.2], [a + w, 0.2], [a + w - 0.22, -0.3], [a - 0.22, -0.3]]; m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: q.map(([x, y]) => bend([s * C + x, 0.44 + y], 0.055)) }], mat: shine, over: ['glass', 'arm'], noShadow: true, tag: 'shine' }); }; bar(-0.14, 0.14); bar(0.07, 0.05); } });
  m.part('frame', () => { const o = { over: ['glass', 'arm', 'shine'] }; for (const s of [-1, 1]) { tube(m, lens(s).map(p => bend(p, 0.01)), 0.075, red, { n: 18, loop: true, ...o, tag: 'frame' }); m.box({ x: [s > 0 ? 1.4 : -1.58, s > 0 ? 1.58 : -1.4], y: [0.62, 0.84], z: [-0.3, -0.12], bevel: 0.03, mat: red, ...o }); } tube(m, smooth([[-0.26, 0.6, 0], [0, 0.68, 0.03], [0.26, 0.6, 0]], 14), 0.075, red, { n: 18, over: [...o.over, 'frame'] }); });
  return m;
}

const bridge = (s) => s.part === 'frame' && s.over.includes('frame');

export const views = {
  topics: ['sunglasses'],
  whole: { says: 'Sunglasses keep bright sun out of your eyes.' },
  parts: {
    says: 'Dark lenses let less light through.',
    shows: [
      { name: 'Dark lenses', hue: 'cyan', of: ['lenses'], tells: 'They stop some of the light.', at: [-0.83, 0.36, -0.25] },
      { name: 'Bridge', hue: 'pink', of: [bridge], tells: 'It sits on your nose.', at: [-0.21, 0.59, -0.05] },
      { name: 'Frame', hue: 'purple', of: ['frame'], tells: 'It holds the lenses.', at: [-1.41, 0.55, -0.6] },
      { name: 'Arms', hue: 'amber', of: ['arms'], tells: 'They hook over your ears.', at: [-1.41, 0.38, -1.84] },
    ],
  },
};
