/** A froglet: a small frog with all four legs that still has the tail of the tadpole it was. It sits and breathes. */
import { along } from '../../kit/flesh.mjs';
import { build as frog, creature as grown, mats as frogMats, paint as frogPaint } from '../frog/model.mjs';

const TAU = 2 * Math.PI, mix = (a, b, t) => a + (b - a) * t;
const LINE = [[0.12, 0.24, 0, 0.15, 0.14], [0.36, 0.17, 0, 0.125, 0.09], [0.64, 0.15, 0.03, 0.085, 0.052], [0.95, 0.15, 0.1, 0.045, 0.027], [1.24, 0.16, 0.2, 0.012, 0.009]];

export function build(t = 0) {
  const b = frog(0.1 + 0.02 * Math.sin(TAU * t)), wag = (x) => 0.05 * Math.max(0, x - 0.3) * Math.sin(TAU * (t - x * 0.5));
  b.tube('tail', LINE.map(([x, y, z, r, w]) => [x, y, z + wag(x), r, w]), { k: 0.06, steps: 8 });
  const mid = along(LINE.slice(1), 25), high = [0, 0.075, 0.12, 0.13, 0.11, 0.065, 0.0];
  for (const up of [1, -0.75]) b.sheet('fin', Array.from({ length: 7 }, (_, i) => mid.map((q, j) => {
    const v = i / 6, k = (j / 24) * 6, n = Math.min(5, Math.floor(k)), tall = mix(high[n], high[n + 1], k - n);
    return [q[0], Math.max(0.012, q[1] + up * (q[3] * 0.7 + v * tall)), q[2] + wag(q[0])];
  })));
  return b;
}
export const mats = { ...frogMats, fin: { color: '#a3a860', gloss: 0.4, thin: 0.45, step: 1.6 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'fin' || name === 'tail') { const spot = Math.sin(p[0] * 26 + 2 * Math.sin(p[1] * 30)) * Math.sin(p[1] * 40 + p[0] * 9) > 0.45; return [name === 'fin' ? 'fin' : 'skin', spot ? 0.6 : 1.1]; }
  const said = frogPaint(name, u, up, side, p, body);
  return said === 'belly' && p[0] > 0.3 ? 'skin' : said; // no pale patch where the tail begins
}
export const creature = { ...grown, view: { ...grown.view, to: [0.24, 0.31, 0], fov: 16.5 }, motion: { seconds: 2, frames: 16 }, still: 0, build, mats, paint };
