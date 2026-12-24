/** An earthworm crawling to the left. Waves of thick and thin run back along its body. One unit is about 8 cm. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease } from '../../kit/legs.mjs';

const N = 110;
export function build(t = 0) {
  const b = new Body(), pts = [], squeeze = (u) => Math.sin(TAU * (2.2 * u - t));
  // Where it is thin it is stretched, so each part slides forward and back as the wave passes.
  for (let i = 0; i <= N; i++) {
    const u = i / N, slide = 0.034 * Math.cos(TAU * (2.2 * u - t)), v = u + slide * 0.6, end = Math.sqrt(1 - clamp((0.09 - u) / 0.093) ** 2) * (1 - 0.72 * ease(clamp((u - 0.72) / 0.28))) * Math.sqrt(1 - clamp((u - 0.965) / 0.0352) ** 2), saddle = 1 + 0.17 * ease(clamp((u - 0.25) / 0.02)) * ease(clamp((0.375 - u) / 0.02));
    const r = Math.max(0.004, 0.076 * end * (1 + 0.15 * squeeze(u)) * saddle), look = 0.16 * ease(clamp((0.16 - u) / 0.16)) * (0.7 + 0.3 * Math.sin(TAU * t));
    pts.push([-0.98 + 1.9 * v, r * 0.94 + look, 0.25 * Math.sin(v * 7.4 + 0.5) * ease(clamp(v * 3)) - 0.02 + 0.05 * ease(clamp((0.2 - u) / 0.2)) * Math.sin(TAU * t + 1), r, r]);
  }
  b.tube('body', pts, { k: 0.01, steps: 2 });
  return b;
}

export const mats = { skin: { color: '#a0604f', gloss: 0.62 }, saddle: { color: '#b57a5f', gloss: 0.5 } };
export function paint(name, u, up, side) {
  const ring = u * 125, f = ring - Math.floor(ring), groove = 1 - 0.4 * Math.exp(-(((f - 0.5) / 0.17) ** 2)), top = clamp(0.5 - up * 0.6); // its body is made of more than a hundred rings
  if (u > 0.258 && u < 0.368) return ['saddle', 1.1 - 0.12 * top];
  return ['skin', groove * (1.25 - 0.45 * top) * (1 - 0.25 * ease(clamp((0.2 - u) / 0.2)) * top) * (1 + 0.12 * ease(clamp((u - 0.4) / 0.5)))];
}
export const creature = { view: { from: [-3.4, 3.4, 5.8], to: [-0.02, 0.05, 0.02], fov: 16.5, size: 1000 }, motion: { seconds: 2.0, frames: 20 }, still: 0.1, step: 0.05, fill: 0.28, build, mats, paint, base: 'skin', cell: 0.0062 };
export { views } from './views.mjs';
