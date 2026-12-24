/** The one light every drawing stands in: a warm key from the upper left, blue sky fill, and Lumina's cyan along the far edges. */
import { add, dot, unit } from './solids.mjs';

export const KEY = unit([-0.5, 0.88, 0.62]);
const RIM = unit([0.8, 0.35, -0.55]);
const KEY_COLOR = [1.72, 1.6, 1.42], SKY = [0.46, 0.53, 0.66], GROUND = [0.2, 0.2, 0.22], RIM_COLOR = [0.12, 0.75, 1.15];

const DUST = [0.2, 0.145, 0.075];
const lin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const srgb = (c) => (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
export const linear = (hex) => [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
const film = (c) => Math.min(1, (c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)); // the ACES curve
export const hex = (rgb) => '#' + rgb.map(c => Math.round(Math.max(0, Math.min(1, srgb(film(c * 0.82)))) * 255).toString(16).padStart(2, '0')).join('');
const step = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** What a mirror sees: dark floor, a bright horizon, a long soft light overhead. */
function room(r) {
  const h = r[1], base = h < 0 ? step(-0.6, 0, h) * 0.35 : 0.62 - 0.3 * step(0, 0.9, h);
  const lamp = step(0.3, 0.46, h) * (1 - step(0.72, 0.9, h)) * step(-0.9, 0.2, -r[0] + 0.5 * r[2]) * 1.9;
  return [base * 0.8 + lamp, base * 0.92 + lamp, base * 1.12 + lamp * 1.02];
}

let middle = 0, fall = 0;
/** Sets how the light falls off over a thing of this size. */
export function stand(points) {
  const t = points.map(p => dot(p, KEY)), lo = Math.min(...t), hi = Math.max(...t);
  middle = (lo + hi) / 2; fall = 0.5 / (hi - lo || 1);
}

/** Colour of one spot (`skin` gives a natural thing its own colour at each place), in linear light. `lit` is 0 in a cast shadow. `open` is how much sky the spot can see. The answer's `edge` is 0 where the surface faces the child and 1 where it turns away (night.mjs gathers light there). */
export function shade(mat, p, n, eye, { lit = 1, open = 1 } = {}) {
  const clean = mat.skin ? mat.skin(p) : mat.rgb ??= linear(mat.color), soil = (mat.dust ?? 0) * (1 - step(0, 1.7, p[1] + 0.25 * Math.sin(p[0] * 5 + p[2] * 3))) * (0.45 + 0.4 * n[1]);
  const base = soil > 0 ? clean.map((c, i) => c + (DUST[i] - c) * soil) : clean, { metal = 0, gloss = 0.4, glow = 0 } = mat;
  const v = unit(add(eye, p, -1)), nv = Math.max(0.02, dot(n, v)), nl = Math.max(0, dot(n, KEY));
  // The lamp is near, so a long face is brighter at the end toward it.
  const lamp = lit * Math.max(0.55, Math.min(1.35, 1 + (dot(p, KEY) - middle) * fall));
  const up = n[1] * 0.5 + 0.5, r = add([-v[0], -v[1], -v[2]], n, 2 * dot(n, v));
  const h = unit(add(KEY, v)), rough = 1 - gloss, power = 4 + 900 * gloss ** 4;
  const shine = Math.max(0, dot(n, h)) ** power * (0.04 + gloss * gloss * 3.4) * nl * lamp;
  const edge = (1 - nv) ** 5, mirror = room(r), rim = Math.max(0, dot(n, RIM));
  return Object.assign(base.map((c, i) => {
    const f0 = 0.04 * (1 - metal) + c * metal, f = f0 + (1 - f0) * edge * gloss;
    const flat = c * (1 - metal) * (KEY_COLOR[i] * nl * lamp + (SKY[i] * up + GROUND[i] * (1 - up)) * open);
    const env = mirror[i] * (1 - rough * 0.6) + SKY[i] * rough * 0.35 * up;
    return flat + env * f * (0.35 + 0.65 * gloss + metal * 0.4) * open + shine * (metal ? c * 1.4 : 0.55) + rim * open * RIM_COLOR[i] * (0.1 + 0.5 * gloss) * (metal ? 0.6 : 0.35 + c) + c * glow;
  }), { edge: 1 - nv });
}
