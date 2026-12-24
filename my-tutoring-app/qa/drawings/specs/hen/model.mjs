/** A red-brown hen (Rhode Island Red) walking to the left. Its head stays where it is while the body catches up, then darts forward. Drawn at three times life size. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, mix } from '../../kit/legs.mjs';
import { add, sub, unit } from '../../kit/solids.mjs';

const DOWN = 0.62, STRIDE = 0.36, SPEED = STRIDE / DOWN;
const seeded = (s) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** The head's place: carried back with the ground while it is held still, then thrust forward, twice a stride. */
function bob(t) { const q = (((t * 2) % 1) + 1) % 1, hold = 0.68, back = (hold / 2) * SPEED; return q < hold ? mix(-back / 2, back / 2, q / hold) : mix(back / 2, -back / 2, ease((q - hold) / (1 - hold))); }

function leg(b, t, side, dy) {
  t = ((t % 1) + 1) % 1;
  const s = clamp((t - DOWN) / (1 - DOWN)), air = t >= DOWN, x = air ? mix(STRIDE / 2, -STRIDE / 2, ease(s)) : mix(-STRIDE / 2, STRIDE / 2, t / DOWN), roll = air ? Math.sin(Math.PI * s ** 0.7) : ease(clamp((t / DOWN - 0.8) / 0.2)) * 0.45;
  const z = side * 0.085, foot = [-0.03 + x, 0.028 + (air ? 0.12 * Math.sin(Math.PI * s) : 0) + (air ? 0 : 0.03 * roll)], hip = [0.0, 0.5 + dy], heel = joint(hip, foot, 0.25, 0.27, 1);
  b.tube('drum', [[hip[0], hip[1] + 0.03, side * 0.1, 0.12, 0.075], [mix(hip[0], heel[0], 0.6), mix(hip[1], heel[1], 0.6), z, 0.062, 0.05], [heel[0], heel[1] + 0.015, z, 0.028, 0.026]], { k: 0.04 });
  b.tube('leg', [[heel[0], heel[1], z, 0.023, 0.022], [mix(heel[0], foot[0], 0.5), mix(heel[1], foot[1], 0.5), z, 0.017, 0.016], [foot[0], foot[1], z, 0.019, 0.018]], { k: 0.012 });
  for (const [a, l] of [[-0.55, 0.12], [0, 0.15], [0.55, 0.12], [Math.PI - 0.25, 0.06]]) { // three toes forward, one back; they close as the foot lifts
    const c = Math.cos(a), n = Math.sin(a) * (1 - 0.6 * (air ? roll : 0)), down = roll * (c > 0 ? 0.75 : -0.3), P = (q, h) => [foot[0] - l * q * c * Math.cos(down), Math.max(0.012, foot[1] - 0.008 + h - l * q * Math.sin(down)), z + l * q * n * side];
    b.tube('leg', [[...P(0, 0), 0.016, 0.016], [...P(0.5, 0.006), 0.0135, 0.0135], [...P(0.88, 0), 0.011, 0.011]], { k: 0.01 });
    b.tube('claw', [[...P(0.9, 0), 0.008, 0.008], [...P(1.1, -0.012), 0.003, 0.003]], { k: 0.004 });
  }
}

const BODY = [[-0.33, 0.66, 0.1, 0.09], [-0.24, 0.62, 0.18, 0.15], [-0.08, 0.6, 0.225, 0.185], [0.1, 0.62, 0.215, 0.18], [0.27, 0.69, 0.155, 0.135], [0.4, 0.78, 0.085, 0.08]];
/** `cock` gives it a rooster's tall comb, long wattles and arching tail. */
export function bird(t, cock = false) {
  const big = cock ? 1.75 : 1, b = new Body(), dy = 0.014 * Math.cos(2 * TAU * (t + 0.08)), r = seeded(23), hx = bob(t), hy = -dy * 0.7;
  b.tube('body', BODY.map(([x, y, h, w]) => [x, y + dy, 0, h, w]), { k: 0.05, steps: 8 });
  const N = [[-0.2, 0.74 + dy, 0, 0.16, 0.125], [-0.3 + hx * 0.4, 0.88 + dy * 0.6, 0, 0.105, 0.09], [-0.355 + hx * 0.85, 1.01 + hy, 0, 0.072, 0.064], [-0.375 + hx, 1.055 + hy, 0, 0.056, 0.048]];
  b.tube('neck', N, { k: 0.05, steps: 8 });
  const h = (x, y, z = 0) => [-0.39 + hx - x, 1.09 + hy + y, z];
  b.tube('face', [[...h(-0.012, 0.006), 0.063, 0.055], [...h(0.045, -0.006), 0.044, 0.038]], { k: 0.02 });
  b.tube('beak', [[...h(0.075, -0.004), 0.025, 0.02], [...h(0.115, -0.014), 0.014, 0.011], [...h(0.138, -0.027), 0.004, 0.004]], { k: 0.008, steps: 6 });
  b.tube('beak', [[...h(0.075, -0.024), 0.012, 0.014], [...h(0.115, -0.031), 0.005, 0.007]], { k: 0.004 });
  // The comb: one thin blade with five points. The wattles hang under the beak.
  b.tube('comb', [[...h(0.07, 0.035), 0.016, 0.01], [...h(0.02, 0.058), 0.02 * big, 0.0105], [...h(-0.035, 0.056), 0.016 * big, 0.0095]], { k: 0.015 });
  [[0.062, 0.062], [0.036, 0.079], [0.008, 0.085], [-0.022, 0.08], [-0.048, 0.066]].forEach(([x, y], i) => b.tube('comb', [[...h(x * 0.75, 0.055), 0.0125 * big ** 0.5, 0.009], [...h((x - 0.004 * i) * big ** 0.6, 0.05 + (y - 0.05) * big ** 1.5), 0.006 * big, 0.006 * big ** 0.6]], { k: 0.01 }));
  for (const s of [1, -1]) {
    const w = 0.012 * Math.sin(2 * TAU * t - 1.2);
    b.tube('comb', [[...h(0.055, -0.045, s * 0.02), 0.015, 0.009], [...h(0.053 + w * 0.4, -0.045 - 0.021 * big ** 1.4, s * 0.023), 0.016 * big ** 0.5, 0.009], [...h(0.052 + w * 0.6, -0.045 - 0.033 * big ** 1.4, s * 0.024), 0.012 * big ** 0.6, 0.0085]], { k: 0.012 });
    b.tube('comb', [[...h(-0.02, -0.03, s * 0.05), 0.016, 0.008]], { k: 0.01 }); // ear lobe
    b.eye('eye', h(0.022, 0.012, s * 0.0445), 0.0145);
    leg(b, t - (s > 0 ? 0 : 0.5), s, dy);
    // The folded wing: rows of feathers, longest at the bottom and back.
    for (const [row, n, len, y0] of [[0, 9, 0.24, -0.045], [1, 9, 0.17, 0.005], [2, 8, 0.12, 0.05], [3, 7, 0.09, 0.085]]) for (let i = 0; i < n; i++) {
      const q = i / (n - 1), x = -0.17 + 0.25 * q, y = 0.63 + y0 + 0.045 * q + dy, z = s * (0.178 + 0.012 * (3 - Math.abs(row - 1)) - 0.035 * q + 0.004 * row);
      b.feather('wing', [x, y, z], unit([1, 0.12 + 0.05 * row - 0.2 * (1 - q), -s * 0.12]), unit([0.12, 0.25, s]), len * (0.85 + 0.2 * q), 0.034 - 0.003 * row, { bend: -0.12, rows: 8 });
    }
    // Small feathers on the breast, sides and rump.
    for (let i = 0; i < 130; i++) {
      const q = (i + 0.5) / 130, x = -0.31 + 0.62 * q, k = Math.max(1, BODY.findIndex(c => c[0] > x)), a = BODY[k - 1], c = BODY[k], f = (x - a[0]) / (c[0] - a[0]), m = a.map((v, j) => mix(v, c[j], f)), g = -1.2 + 2.6 * ((i * 0.618) % 1);
      if (q < 0.45 && Math.sin(g) > 0.35) continue; // the cape covers these
      const n = unit([-0.5 * (1 - q * 1.7), Math.sin(g), s * Math.cos(g)]);
      const at = [x, m[1] + dy + m[2] * 1.0 * Math.sin(g), s * m[3] * 1.0 * Math.cos(g)], d = unit([1, -0.45 + 0.75 * q, 0]), e = unit(add(d, n, -(d[0] * n[0] + d[1] * n[1])));
      b.feather('plume', add(at, n, 0.004), e, n, 0.1 + 0.02 * r(), 0.034, { rows: 7, hug: 0.012 });
    }
    // The cape of long neck feathers.
    for (let i = 0; i < 64; i++) {
      const q = 0.04 + 0.92 * (i / 63), j = Math.min(2, Math.floor((1 - q) * 3)), f = (1 - q) * 3 - j, m = N[j].map((v, k) => mix(v, N[j + 1][k], f)), d = unit(sub(N[j], N[j + 1])), g0 = -1.5 + 3 * ((i * 0.618) % 1), g = q < 0.38 ? Math.min(g0, 0.1 + q) : g0, n = unit(add([0, 0, s * Math.cos(g)], [-d[1], d[0], 0], Math.sin(g)));
      b.feather('cape', add(m.slice(0, 3), n, m[4]), d, n, 0.1 + 0.05 * (1 - q), 0.02 + 0.006 * (1 - q), { narrow: 0.4, rows: 7, hug: 0.012 });
    }
  }
  const wag = 0.03 * Math.sin(2 * TAU * t);
  if (cock) for (let i = 0; i < 26; i++) { // long feathers arch up and over, then fall
    const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 12, a = mix(1.35, 0.35, q) + wag, l = 0.34 - 0.13 * Math.abs(q - 0.35), P = (d, f) => [0.31 + 0.05 * q + d * Math.cos(a - f), 0.8 - 0.07 * q + dy + d * Math.sin(a - f), s * (0.02 + 0.05 * q + 0.12 * d * (0.3 + q))];
    b.lock('sickle', [P(0, 0), P(l * 0.6, 0.05), P(l * 1.05, 0.38), P(l * 1.3, 0.85), P(l * 1.4, 1.25)], 0.033 - 0.008 * q, { flat: 0.22, n: 16, root: 0.6, tip: 0.12 });
  }
  else for (let i = 0; i < 14; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 6, a = mix(0.95, 0.2, q) + wag; b.feather('tail', [0.3 + 0.05 * q, 0.79 - 0.05 * q + dy, s * 0.022], unit([Math.cos(a), Math.sin(a), s * 0.12]), unit([-Math.sin(a) * 0.3, Math.cos(a) * 0.3, s]), 0.235 - 0.05 * q, 0.04, { bend: 0.06 }); }
  for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1, q = Math.floor(i / 2) / 7, a = mix(0.9, 0.05, q) + wag; b.feather('plume', [0.26 + 0.05 * q, 0.79 - 0.09 * q + dy, s * 0.05], unit([Math.cos(a), Math.sin(a), s * 0.15]), unit([-Math.sin(a) * 0.4, Math.cos(a) * 0.4, s]), 0.16, 0.036, { bend: 0.02 }); }
  return b;
}
export const build = (t = 0) => bird(t);

export const mats = {
  red: { color: '#6a2c12', gloss: 0.3 }, cape: { color: '#7a3714', gloss: 0.42 }, tail: { color: '#2a1d18', gloss: 0.55 }, comb: { color: '#a81818', gloss: 0.35 }, leg: { color: '#c08a2a', gloss: 0.35 }, beak: { color: '#a8783a', gloss: 0.45 }, iris: { color: '#c4641a', gloss: 0.8 }, pupil: { color: '#080606', gloss: 0.95 }, claw: { color: '#4a3a2a', gloss: 0.5 },
};
export function paint(name, u, up, side, p, body) {
  if (name === 'eye') { const e = body.eyes.reduce((m, q) => (Math.abs(q.at[2] - p[2]) < Math.abs(m.at[2] - p[2]) ? q : m)); return Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) < e.r * 0.52 ? 'pupil' : 'iris'; }
  if (name === 'comb' || name === 'face') return ['comb', name === 'face' ? 0.85 : 1];
  if (name === 'beak' || name === 'leg' || name === 'claw') return name;
  const rim = clamp((Math.abs(up) - 0.65) * 3);
  if (name === 'tail') return ['tail', 0.9 + 0.4 * rim];
  if (name === 'cape' || name === 'neck') return ['cape', name === 'neck' ? 0.8 : 0.7 + 0.45 * u + 0.15 * rim];
  if (name === 'wing') return ['red', 0.75 + 0.3 * u + 0.35 * rim];
  if (name === 'plume') return ['red', 0.8 + 0.3 * u + 0.25 * rim];
  return ['red', 0.8];
}
export const creature = { view: { from: [-4.2, 2.1, 7.2], to: [0, 0.6, 0], fov: 12.5, size: 1000 }, motion: { seconds: 0.9, frames: 22 }, still: 0.3, step: 0.075, fill: 0.22, build, mats, paint, base: 'red', cell: 0.0075 };
export { views } from './views.mjs';
