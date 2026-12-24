/** An open hand with its palm to the child and a blue sleeve cuff. One unit is about nine centimetres. */
import { Body } from '../../kit/flesh.mjs';
import { cuff, hand, palmLines, people } from '../../kit/human.mjs';

export function build() {
  const b = new Body();
  hand(b);
  cuff(b, 'cuff', (a, o, y) => [(0.27 + o) * Math.cos(a), y, (0.2 + o) * Math.sin(a)], { low: -0.42, high: -0.95, thick: 0.08 });
  return b;
}
export const mats = people('light', { cloth: { color: '#1c56a8', gloss: 0.08 } });
export function paint(name, u, up, side, p) {
  if (name === 'cuff') return ['cloth', u > 0.3 && u < 0.36 ? 0.7 : 1];
  if (/finger/.test(name)) return ['skin', (1 - 0.3 * [0.16, 0.4, 0.72].reduce((s, q) => s + Math.exp(-(((u - q) / 0.012) ** 2)), 0)) * (1 + 0.06 * u)];
  return ['skin', palmLines(p[0], p[1])];
}
export const creature = { view: { from: [-1.4, 1.4, 9.6], to: [0.1, 0.5, 0], fov: 17.5, size: 900 }, floating: true, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.014 };
export { views } from './views.mjs';
