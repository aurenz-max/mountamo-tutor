/** A bare foot standing, with a rolled trouser leg above it. One unit is about ten centimetres. */
import { Body } from '../../kit/flesh.mjs';
import { cuff, foot, footPaint, people } from '../../kit/human.mjs';

export function build() {
  const b = new Body();
  foot(b);
  b.tube('foot', [[0.52, 1.1, 0, 0.27, 0.25], [0.53, 1.5, 0, 0.33, 0.3]], { k: 0.12 });
  cuff(b, 'cuff', (a, o, y) => [0.55 + (0.42 + o) * Math.cos(a), y + 0.03 * Math.sin(a * 3), (0.39 + o) * Math.sin(a)], { low: 1.42, high: 2.0, thick: 0.08 });
  return b;
}
export const mats = people('brown', { cloth: { color: '#234f8e', gloss: 0.08 } });
export const paint = (name, u, up, side, p, body) => (name === 'cuff' ? ['cloth', 1] : footPaint(name, p, body) ?? 'skin');
export const creature = { view: { from: [-6.4, 4.0, 7.2], to: [-0.25, 0.85, 0], fov: 16.5, size: 900 }, fill: 0.2, build, mats, paint, base: 'skin', cell: 0.015 };
export { views } from './views.mjs';
