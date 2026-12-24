/** A mallard drake waddling to the left. Drawn at about three times life size. */
import { Body } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, mix } from '../../kit/legs.mjs';
import { add, unit } from '../../kit/solids.mjs';

const DOWN = 0.6, STRIDE = 0.24;
function leg(b, t, side, dy, sway) {
  t = ((t % 1) + 1) % 1;
  const s = clamp((t - DOWN) / (1 - DOWN)), air = t >= DOWN, x = air ? mix(STRIDE / 2, -STRIDE / 2, ease(s)) : mix(-STRIDE / 2, STRIDE / 2, t / DOWN), roll = air ? Math.sin(Math.PI * s ** 0.7) : ease(clamp((t / DOWN - 0.8) / 0.2)) * 0.5;
  const z = side * 0.095, foot = [-0.02 + x, 0.03 + (air ? 0.075 * Math.sin(Math.PI * s) : 0.03 * roll)], hip = [0.04, 0.34 + dy], heel = joint(hip, foot, 0.16, 0.18, 1);
  b.tube('thigh', [[hip[0], hip[1] + 0.02, side * 0.1 + sway, 0.085, 0.065], [heel[0], heel[1] + 0.02, z, 0.034, 0.03]], { k: 0.04 });
  b.tube('leg', [[heel[0], heel[1], z, 0.021, 0.02], [foot[0], foot[1], z, 0.017, 0.017]], { k: 0.012 });
  // Three toes with skin between them. The foot folds shut as it comes forward.
  const tips = [[-0.62, 0.165], [0, 0.185], [0.62, 0.165]].map(([a, l]) => { const n = Math.sin(a) * (1 - 0.65 * (air ? roll : 0)), c = Math.cos(a), down = roll * 0.9; return [foot[0] - l * c * Math.cos(down), Math.max(0.01, foot[1] - 0.016 - l * c * Math.sin(down)), z + l * n]; }), at = [foot[0], foot[1] - 0.006, z];
  for (const p of tips) b.tube('leg', [[...at, 0.0135, 0.0135], [...[0, 1, 2].map(i => mix(at[i], p[i], 0.5)), 0.0105, 0.0105], [...p, 0.008, 0.008]], { k: 0.008 });
  b.tube('leg', [[...at, 0.01, 0.01], [at[0] + 0.045, Math.max(0.012, at[1] + 0.01 * roll), z, 0.006, 0.006]], { k: 0.008 });
  for (const i of [0, 1]) b.sheet('web', Array.from({ length: 6 }, (_, u) => Array.from({ length: 6 }, (_, v) => { const q = v / 5, k = (u / 5) * (0.97 - 0.1 * Math.sin(Math.PI * q)); return [0, 1, 2].map(c => mix(at[c], mix(tips[i][c], tips[i + 1][c], q), k)); })));
}

export function build(t = 0) {
  const b = new Body(), dy = 0.01 * Math.cos(2 * TAU * (t + 0.1)), roll = Math.sin(TAU * (t - 0.05)), sway = 0.022 * roll, tip = 0.09 * roll;
  /** The body rocks over the foot that is down. */
  const R = (x, y, z) => [x, y + dy + tip * z, z + sway - tip * (y - 0.45)], P = (x, y, z, r, w) => [...R(x, y, z), r, w];
  b.sway = sway;
  b.tube('body', [P(-0.42, 0.57, 0, 0.1, 0.095), P(-0.32, 0.51, 0, 0.17, 0.155), P(-0.12, 0.47, 0, 0.205, 0.2), P(0.1, 0.475, 0, 0.19, 0.19), P(0.3, 0.52, 0, 0.125, 0.135), P(0.45, 0.565, 0, 0.06, 0.08)], { k: 0.05, steps: 9 });
  const nod = 0.018 * Math.cos(2 * TAU * (t - 0.1)), h = (f, u, z = 0) => [-0.45 - f - nod, 0.955 - 0.6 * dy + u, z + sway * 0.25];
  b.tube('neck', [P(-0.34, 0.6, 0, 0.12, 0.11), [-0.415 - nod * 0.3, 0.72 + dy * 0.7, sway * 0.7, 0.078, 0.074], [-0.435 - nod * 0.7, 0.84, sway * 0.4, 0.062, 0.058], [...h(-0.01, -0.02), 0.068, 0.062]], { k: 0.05, steps: 9 });
  b.tube('head', [[...h(-0.03, 0.0), 0.076, 0.068], [...h(0.035, 0.0), 0.072, 0.062], [...h(0.075, -0.012), 0.045, 0.042]], { k: 0.03, steps: 7 });
  b.tube('bill', [[...h(0.095, -0.012), 0.032, 0.033], [...h(0.15, -0.032), 0.019, 0.034], [...h(0.215, -0.044), 0.0115, 0.038], [...h(0.245, -0.045), 0.007, 0.03]], { k: 0.014, steps: 8 });
  b.tube('bill', [[...h(0.1, -0.042), 0.012, 0.026], [...h(0.215, -0.06), 0.005, 0.031]], { k: 0.005 });
  for (const s of [1, -1]) {
    b.tube('nostril', [[...h(0.137, -0.012, s * 0.026), 0.0045, 0.006]], { k: 0.003, cut: true });
    b.eye('eye', b.outside(h(0.032, 0.016, s * 0.03), [-0.2, 0, s * 0.98], -0.008), 0.0135);
    leg(b, t - (s > 0 ? 0 : 0.5), s, dy, sway);
    // The folded wing: small feathers in front, a blue bar, then long flight feathers that cross over the tail.
    for (const [name, n, len, x0, dx, y0, up, wide] of [['flight', 7, 0.36, 0.0, 0.16, 0.5, 0.03, 0.036], ['bar', 6, 0.17, 0.0, 0.13, 0.5, 0.02, 0.034], ['wing', 9, 0.2, -0.17, 0.26, 0.505, 0.05, 0.036], ['wing', 9, 0.16, -0.21, 0.26, 0.55, 0.045, 0.034], ['wing', 8, 0.13, -0.21, 0.24, 0.59, 0.04, 0.032], ['back', 8, 0.2, -0.16, 0.26, 0.63, 0.03, 0.036]]) for (let i = 0; i < n; i++) {
      const q = i / (n - 1), y = y0 + up * q + (name === 'flight' ? 0.012 * i : 0), n1 = unit([0.05, name === 'back' ? 0.9 : 0.35, s]), n2 = unit([n1[0], n1[1] + tip * n1[2], n1[2] - tip * n1[1]]);
      b.feather(name, R(x0 + dx * q, y, s * 0.1), unit([1, name === 'flight' ? 0.12 : 0.04, -s * (name === 'flight' ? 0.22 : 0.05)]), n2, len, wide, { rows: 9, hug: { flight: 0.012, bar: 0.02, wing: 0.028, back: 0.036 }[name] - 0.004 * (i % 2) });
    }
    for (let i = 0; i < 6; i++) { const q = i / 5; b.feather('tail', R(0.36 + 0.015 * i, 0.6 - 0.012 * i, s * (0.012 + 0.05 * q)), unit([1, 0.3 - 0.12 * q, s * 0.45 * q]), unit([-0.2, 1, s * 0.3]), 0.2 - 0.03 * q, 0.03, { bend: 0.05, rows: 9 }); }
  }
  for (const s of [1, -1]) b.lock('curl', [R(0.4, 0.635, s * 0.012), R(0.49, 0.68, s * 0.014), R(0.535, 0.745, s * 0.016), R(0.495, 0.785, s * 0.018), R(0.455, 0.755, s * 0.02)], 0.017, { n: 14, flat: 0.5, tip: 0.2 }); // only drakes have the curl
  return b;
}

export const mats = {
  green: { color: '#0f4a30', gloss: 0.75 }, white: { color: '#d0cbc0', gloss: 0.2 }, chestnut: { color: '#4f2a1b', gloss: 0.25 }, grey: { color: '#9a958c', gloss: 0.16 }, brown: { color: '#5f5145', gloss: 0.22 }, blue: { color: '#23408f', gloss: 0.6 }, black: { color: '#17171a', gloss: 0.5 },
  bill: { color: '#b59a2a', gloss: 0.45 }, leg: { color: '#c8591a', gloss: 0.35 }, eye: { color: '#0b0706', gloss: 0.95 },
};
export function paint(name, u, up, side, p) {
  const rim = clamp((Math.abs(up) - 0.6) * 3);
  if (name === 'eye' || name === 'bill') return name;
  if (name === 'nostril') return ['black', 0.6];
  if (name === 'leg' || name === 'web') return ['leg', name === 'web' ? 0.85 : 1];
  if (name === 'curl') return 'black';
  if (name === 'tail') return ['white', 0.85 + 0.2 * rim];
  if (name === 'flight') return ['brown', 0.6 + 0.4 * rim];
  if (name === 'bar') return u > 0.86 ? 'white' : u > 0.42 ? 'blue' : ['brown', 0.8];
  if (name === 'wing' || name === 'back') return [name === 'wing' ? 'grey' : 'brown', 0.72 + 0.25 * u + 0.28 * rim];
  if (/head|neck/.test(name) && p[1] > 0.775) return ['green', 1 + 0.12 * Math.sin(p[1] * 160 + p[0] * 60)];
  if (/head|neck/.test(name) && p[1] > 0.745) return 'white';
  const x = p[0], fine = 1 + 0.05 * Math.sin(x * 130 + 8 * p[1]) * Math.sin(p[1] * 90 + 7 * x), breast = -0.24 + 0.35 * (p[1] - 0.5);
  if (x < breast) return ['chestnut', 1 + 0.05 * Math.sin(x * 90 + 9 * p[2]) * Math.sin(p[1] * 80 + 4 * x)];
  if (x > 0.3 + 0.2 * (0.5 - p[1])) return 'black';
  return ['grey', fine * 1.15];
}
export const creature = { view: { from: [-4.4, 2.0, 7.2], to: [-0.05, 0.5, 0], fov: 11.5, size: 1000 }, motion: { seconds: 0.9, frames: 22 }, still: 0.3, step: 0.07, fill: 0.22, build, mats, paint, base: 'grey', cell: 0.0066 };
export { views } from './views.mjs';
