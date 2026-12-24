/**
 * Lumina's picture look, for drawings made from models: one night, one light. A thing keeps its real colours, but glows: each
 * surface is a deep fill of its own hue, and each piece has a bright line of that hue round it. The same look is asked of the
 * image model in `service/pictures/look.ts`. Chris chose it on 2026-12-23.
 */
const NIGHT = [11, 18, 36], SLATE = [203, 213, 225];
const rgbOf = (h) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const hexOf = (c) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const lum = (c) => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255;

/** The pure hue of a colour, 0 to 255. Greys, blacks and whites have none, and take pale slate. */
function hue(c) {
  const top = Math.max(...c, 1), sat = (top - Math.min(...c)) / top, w = Math.max(0, Math.min(1, (sat - 0.1) / 0.22));
  return c.map((v, i) => Math.max(0.2, v / top) * 255 * w + SLATE[i] * (1 - w));
}
const glow = (c) => hue(c).map(v => v * 0.78 + 56);

const seen = new Map();
/** A daylight colour as it looks at night: itself, cleaner. `edge`: 1 where the surface turns away from the child, and the light gathers. */
export function fillAt(day, edge = 0) {
  const e = Math.round(Math.max(0, (edge - 0.25) / 0.75) ** 1.8 * 12) / 12, key = day + e;
  let to = seen.get(key);
  if (!to) { const c = rgbOf(day), h = hue(c), g = glow(c), k = 0.1 + 0.9 * lum(c); seen.set(key, to = hexOf(h.map((v, i) => { const own = (v * k * 0.5 + c[i] * 0.5) * 0.94 + NIGHT[i] * 0.06; return own + (g[i] - own) * e * 0.7; }))); }
  return to;
}

/** The line round a piece whose surface has these colours. */
export function lineOf(colours) {
  const sum = [0, 0, 0];
  for (const d of colours) rgbOf(d).forEach((v, i) => { sum[i] += v; });
  return hexOf(glow(sum.map(v => v / (colours.length || 1))));
}

/** The soft light close round a thing: an outline (by its id) drawn wide and faint, a few times over, under everything. No blur filter, so it can move. */
export const halo = (id, colour, unit = 1) => [4, 8, 13, 19].map(w => `<use href="#${id}" stroke="${colour}" stroke-opacity=".11" stroke-width="${+(w * unit).toFixed(1)}"/>`).join('');
