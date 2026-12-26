/** The caterpillar of the monarch butterfly crawling to the left: thin bands of black, yellow and white, and a pair of black feelers at each end. */
import { TAU, clamp } from '../../kit/legs.mjs';
import { build as crawl, creature as other, mats as otherMats } from '../caterpillar/model.mjs';

const RINGS = 11, X0 = -0.72, LONG = 1.5;
export function build(t = 0) {
  const b = crawl(t), wave = 0.025 * Math.sin(TAU * t);
  b.meshes = b.meshes.filter((m) => m.name !== 'feeler');
  const long = (x, y, dx, dy) => { for (const s of [1, -1]) { const root = b.outside([x, y, s * 0.07], [0, 0.9, s * 0.4], -0.01); b.lock('feeler', [root, [root[0] + dx * 0.45, root[1] + dy * 0.6, root[2] + s * 0.03], [root[0] + dx + wave, root[1] + dy, root[2] + s * 0.07]], 0.02, { flat: 1, root: 1, tip: 0.35, n: 12 }); } };
  long(-0.62, 0.62, -0.2, 0.3); long(0.6, 0.35, 0.13, 0.17);
  return b;
}
export const mats = { ...otherMats, white: { color: '#d9d8cc', gloss: 0.42 }, yellow: { color: '#e0b01c', gloss: 0.42 }, black: { color: '#141318', gloss: 0.55 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'feeler' || name === 'leg' || name === 'foot') return 'black';
  if (name === 'head') { const a = Math.abs(Math.sin(Math.atan2(p[2], p[1] - 0.5) * 3.2)); return a > 0.62 ? 'yellow' : 'black'; }
  const ring = clamp((p[0] - X0) / LONG) * RINGS, f = ring - Math.floor(ring);
  return f < 0.16 ? 'white' : f < 0.34 ? 'black' : f < 0.62 ? 'yellow' : f < 0.8 ? 'black' : 'white';
}
export const creature = { ...other, view: { from: [-3.4, 2.4, 5.8], to: [-0.04, 0.38, 0], fov: 17, size: 1000 }, build, mats, paint };
