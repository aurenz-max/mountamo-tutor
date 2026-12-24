/** A spider's web with dew, hung between two twigs. Decimetres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.8, 0.9, 9], to: [0, 0, 0], fov: 26, size: 1000 }, ground = false;
const silk = paint('#d7e6f5', 0.6), dew = { color: '#8fd3ff', gloss: 1, glow: 0.35 }, twig = paint('#6b4a2c', 0.15);

export function build(t = 0) {
  const m = new Model(), n = 14, spoke = Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI + 0.13 * Math.sin(i * 2.7); return [Math.cos(a), Math.sin(a), 1.3 + 0.12 * Math.sin(i * 1.9)]; });
  const blow = (x, y) => 0.14 * Math.sin(2 * Math.PI * t) * Math.max(0, 1 - Math.hypot(x, y) / 1.7), P = (x, y) => [x, y, blow(x, y)];
  m.part('twigs', () => {
    tube(m, smooth([[-1.75, -1.75, 0], [-1.6, -0.7, 0.03], [-1.62, 0.4, 0], [-1.42, 1.75, 0]], 30), (k) => 0.1 - 0.035 * k, twig, { tag: 'twig' });
    tube(m, smooth([[1.5, -1.75, 0], [1.66, -0.5, 0], [1.54, 0.6, 0.03], [1.72, 1.75, 0]], 30), (k) => 0.1 - 0.035 * k, twig, { tag: 'twig' });
    tube(m, smooth([[-1.5, 1.42, 0], [-0.5, 1.55, 0.02], [0.7, 1.46, 0], [1.66, 1.62, 0]], 30), (k) => 0.055 + 0.02 * k, twig, { tag: 'twig' });
  });
  m.part('web', () => {
    const o = { over: 'twig', noShadow: true };
    spoke.forEach(([c, s, l]) => { const far = Math.min(1.62 / Math.max(0.02, Math.abs(c)), (s > 0 ? 1.5 : 1.75) / Math.max(0.02, Math.abs(s))), e = s < -0.75 ? l * 1.05 : far; m.hose({ pts: [P(0, 0), P(c * e * 0.5, s * e * 0.5), P(c * e, s * e)], r: 0.013, mat: silk, ...o }); });
    // Each round of thread sags a little toward the middle between two spokes.
    for (let k = 1; k <= 9; k++) for (let i = 0; i < n; i++) {
      const [a, b] = [spoke[i], spoke[(i + 1) % n]], r = 0.12 + (k / 9) * 1.12, A = [a[0] * r, a[1] * r], B = [b[0] * r, b[1] * r], M = [(A[0] + B[0]) * 0.465, (A[1] + B[1]) * 0.465];
      m.hose({ pts: [P(...A), P(...M), P(...B)], r: 0.0095, mat: silk, ...o });
      if ((i * 7 + k * 5) % 6 === 0) m.ball({ at: P(M[0], M[1] - 0.01), r: 0.03, mat: dew, over: 'twig', noShadow: true });
    }
  });
  return m;
}
export const motion = { seconds: 3.6, frames: 24, build, slip: 3 };

export const views = {
  topics: ['spider web', 'spider webs', 'spider s web', 'spiderweb', 'spiderwebs'],
  whole: { says: 'A spider makes its web from silk.' },
  parts: {
    says: 'The spider makes the straight lines first. Then it goes round and round with sticky silk.',
    shows: [
      { name: 'Straight lines', hue: 'purple', of: [(s) => s.hose?.r === 0.013], tells: 'They are strong, and the spider walks here.', at: [0, 0, 0] },
      { name: 'Sticky rings', hue: 'cyan', of: [(s) => s.hose?.r === 0.0095], tells: 'They catch the bugs.', at: [0.5, 0.53, 0.05] },
      { name: 'Dew drops', hue: 'blue', of: ['web'], tells: 'They are tiny drops of water.', at: [-0.01, -0.57, 0.06] },
      { name: 'Twigs', hue: 'amber', of: ['twigs'], tells: 'They hold the web up.', at: [-1.75, -1.79, -0.12] },
    ],
  },
};
