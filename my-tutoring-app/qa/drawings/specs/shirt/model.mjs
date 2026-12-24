/** A striped T-shirt, spread out. Decimetres times two. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-0.7, 1.4, 9], to: [0, 0, 0], fov: 22, size: 800 }, ground = false;
const blue = { color: '#1a62b8', gloss: 0.06 }, white = { color: '#d9dee6', gloss: 0.06 }, inside = paint('#0c3468', 0.03);

export function build() {
  const m = new Model(), puff = (x, y) => 0.2 * Math.sqrt(Math.max(0, 1 - (x / 0.98) ** 4)) + 0.035 * Math.sin(x * 5 + y * 2.2) * (0.6 - y * 0.3) + 0.02 * Math.sin(x * 11 - y * 4);
  const wide = (y) => 0.86 + 0.06 * Math.max(0, -y) + 0.03 * Math.sin(y * 3), top = (x) => 1.25 - 0.2 * Math.max(0, Math.abs(x) - 0.3) - (Math.abs(x) < 0.36 ? 0.3 * Math.sqrt(1 - (x / 0.36) ** 2) : 0);
  m.part('collar', () => m.ext({ pts: Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [0.36 * Math.cos(a), 1.23 + (Math.sin(a) > 0 ? 0.05 : 0.3) * Math.sin(a)]; }).slice(0, 24), from: -0.06, to: -0.02, mat: inside, tag: 'neck' }));
  m.part('sleeves', () => { for (const s of [-1, 1]) { const g = (u, v) => { const x = 0.62 + 0.92 * u, y = 1.17 - 0.52 * u - v * (0.66 - 0.12 * u); return [s * (x - v * 0.2 * u - 0.06 * v), y - 0.06 * u * v, 0.16 * Math.sin(Math.PI * (0.08 + 0.84 * v)) + 0.02 * Math.sin(u * 9 + v * 5)]; }; mesh(m, Array.from({ length: 13 }, (_, i) => Array.from({ length: 13 }, (_, j) => g(i / 12, j / 12))), { mat: blue, ring: false, tag: 'sleeve', over: 'neck' }); tube(m, Array.from({ length: 13 }, (_, j) => { const p = g(1, j / 12); return [p[0], p[1], p[2] + 0.01]; }), 0.028, white, { n: 8, over: 'sleeve', tag: 'cuff' }); } });
  // Each stripe is its own band of cloth.
  m.part('body', () => { const N = 11, y0 = -1.45, y1 = 1.25; for (let k = 0; k < N; k++) { const a = y0 + (k / N) * (y1 - y0), b = y0 + ((k + 1) / N) * (y1 - y0); mesh(m, Array.from({ length: 6 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const y = a + (i / 5) * (b - a), x = (j / 20 - 1) * wide(y), yy = Math.min(y, top(x)); return [x, yy, puff(x, yy)]; })), { mat: k % 2 ? white : blue, ring: false, over: ['sleeve', 'neck', 'cuff'], tag: 'body' }); } });
  m.part('collar', () => tube(m, Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * 0.36; return [x * 1.02, top(Math.sign(x) * Math.min(0.3599, Math.abs(x))) + 0.0, puff(x, 1) + 0.02 - 0.12 * (x / 0.36) ** 4]; }), 0.045, white, { n: 10, over: ['body', 'neck'] }));
  m.part('hem', () => tube(m, Array.from({ length: 25 }, (_, i) => { const x = (i / 12 - 1) * wide(-1.45); return [x, -1.44, puff(x, -1.45)]; }), 0.022, blue, { n: 8, over: 'body' }));
  return m;
}

export const views = {
  topics: ['t-shirt', 't-shirts', 'tee shirt', 'a shirt', 'shirts'],
  whole: { says: 'A shirt keeps your top half warm.' },
  parts: {
    says: 'Your head goes through the collar. Your arms go through the sleeves.',
    shows: [
      { name: 'Collar', hue: 'pink', of: ['collar'], tells: 'It goes round your neck.', at: [0.02, 1.08, 0.07] },
      { name: 'Sleeves', hue: 'cyan', of: ['sleeves'], tells: 'They cover your arms.', at: [-1.21, 0.49, 0.01] },
      { name: 'Body', hue: 'blue', of: ['body'], tells: 'It covers your chest and tummy.', at: [-0.01, 0, 0.17] },
      { name: 'Hem', hue: 'amber', of: ['hem'], tells: 'It is folded and sewn at the bottom.', at: [-0.45, -1.48, 0.1] },
    ],
  },
};
