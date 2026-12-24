/** A red shore crab facing the child and stepping sideways to the left. One unit is about 9 cm. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, mix } from '../../kit/legs.mjs';

export function build(t = 0) {
  const b = new Body(), dy = 0.012 * Math.cos(2 * TAU * t), Q = (x, y, z) => [x, y + dy, z];
  // The shell is wider than it is long, so it runs from side to side.
  b.tube('shell', [[-0.5, 0.33, 0.05, 0.05, 0.08], [-0.42, 0.335, 0.03, 0.115, 0.2], [-0.24, 0.34, 0.0, 0.17, 0.33], [0, 0.345, 0, 0.19, 0.37], [0.24, 0.34, 0.0, 0.17, 0.33], [0.42, 0.335, 0.03, 0.115, 0.2], [0.5, 0.33, 0.05, 0.05, 0.08]].map((p) => [...Q(p[0], p[1], p[2]), p[3], p[4]]), { k: 0.02, steps: 9 });
  b.tube('belly', [[...Q(-0.3, 0.24, 0), 0.08, 0.22], [...Q(0.3, 0.24, 0), 0.08, 0.22]], { k: 0.03 });
  for (let i = -3; i <= 3; i++) if (i) b.tube('shell', [[...Q(i * 0.125, 0.33 - 0.004 * i * i, 0.375 - 0.017 * i * i), 0.03, 0.03], [...Q(i * 0.13, 0.33 - 0.004 * i * i, 0.415 - 0.018 * i * i), 0.006, 0.006]], { k: 0.02 }); // teeth along the front edge
  for (const s of [1, -1]) {
    const w = 0.012 * Math.sin(TAU * t + s);
    b.tube('stalk', [[...Q(s * 0.1, 0.38, 0.33), 0.028, 0.028], [...Q(s * 0.125 + w, 0.52, 0.39), 0.022, 0.022]], { k: 0.02 });
    b.eye('eye', Q(s * 0.127 + w, 0.55, 0.393), 0.043);
    b.lock('feeler', [Q(s * 0.05, 0.36, 0.37), Q(s * 0.09 + w, 0.42, 0.5), Q(s * 0.2 + w * 3, 0.4, 0.6)], 0.0075, { flat: 1, root: 1, tip: 0.3, n: 10 });
    b.tube('mouth', [[...Q(s * 0.05, 0.27, 0.32), 0.05, 0.03], [...Q(s * 0.04, 0.2, 0.3), 0.03, 0.03]], { k: 0.02 });
    // Four walking legs on each side. Every other one steps together.
    for (let i = 0; i < 4; i++) {
      const q = (((t + ((i + (s > 0 ? 1 : 0)) % 2) * 0.5) % 1) + 1) % 1, air = q > 0.55, k = air ? (q - 0.55) / 0.45 : q / 0.55, sw = air ? mix(0.075, -0.075, ease(k)) : mix(-0.075, 0.075, k), up = air ? 0.085 * Math.sin(Math.PI * k) : 0;
      const z = 0.17 - 0.125 * i, fan = [0.3, 0.1, -0.12, -0.32][i], far = [0.93, 1.02, 0.99, 0.86][i], hip = Q(s * 0.38, 0.27, z), knee = [s * (0.4 + (far - 0.4) * 0.55) + sw * 0.5, 0.45 + up * 0.8 + dy * 0.6, z + fan * 0.5], shin = [s * (far - 0.1) + sw * 0.9, 0.2 + up, z + fan * 0.85], foot = [s * far + sw, 0.012 + up, z + fan];
      b.tube('leg', [[...hip, 0.052, 0.052], [mix(hip[0], knee[0], 0.6), mix(hip[1], knee[1], 0.62), mix(hip[2], knee[2], 0.6), 0.052, 0.05], [...knee, 0.041, 0.041]], { k: 0.012 });
      b.tube('leg', [[...knee, 0.037, 0.037], [...shin, 0.034, 0.034]], { k: 0.008 });
      b.tube('tip', [[...shin, 0.029, 0.029], [mix(shin[0], foot[0], 0.5) + s * 0.012, mix(shin[1], foot[1], 0.5), mix(shin[2], foot[2], 0.5), 0.022, 0.022], [...foot, 0.006, 0.006]], { k: 0.008, steps: 4 });
    }
    // The big claws, held in front. One is a little larger.
    const big = s < 0 ? 1.12 : 0.96, sway = 0.02 * Math.sin(TAU * t + (s > 0 ? 0 : 1.6)), bite = 0.35 + 0.22 * Math.sin(TAU * t + (s > 0 ? 0 : 2)), el = Q(s * 0.67, 0.31 + sway, 0.42), wr = Q(s * 0.56, 0.3 + sway * 1.5, 0.63);
    b.tube('arm', [[...Q(s * 0.4, 0.29, 0.24), 0.062, 0.062], [...el, 0.078, 0.075]], { k: 0.012 });
    b.tube('arm', [[...el, 0.066, 0.066], [...wr, 0.07, 0.07]], { k: 0.01 });
    const G = (f, u, z = 0) => { const a = 0.42, c = Math.cos(a), n = Math.sin(a), F = f * big; return [wr[0] - s * (F * c * 0.92), wr[1] + 0.0 + F * n * 0.55 + u * big, wr[2] + 0.02 + F * 0.42 + z * big]; };
    b.tube('claw', [[...G(0.03, 0.0), 0.075 * big, 0.07 * big], [...G(0.15, 0.02), 0.13 * big, 0.092 * big], [...G(0.27, 0.0), 0.105 * big, 0.078 * big]], { k: 0.012, steps: 6 });
    b.tube('pinch', [[...G(0.25, -0.045), 0.062 * big, 0.055 * big], [...G(0.38, -0.05), 0.043 * big, 0.04 * big], [...G(0.5, -0.0), 0.014 * big, 0.014 * big]], { k: 0.02, steps: 6 });
    const o = (f, u) => G(0.25 + f * Math.cos(bite) - u * Math.sin(bite), 0.055 + f * Math.sin(bite) + u * Math.cos(bite));
    b.tube('pinch', [[...o(-0.01, 0), 0.052 * big, 0.05 * big], [...o(0.12, 0.018), 0.04 * big, 0.038 * big], [...o(0.25, -0.03), 0.013 * big, 0.013 * big]], { k: 0.008, steps: 6 });
  }
  return b;
}

export const mats = { red: { color: '#a8361a', gloss: 0.6 }, pale: { color: '#c08a62', gloss: 0.5 }, dark: { color: '#2a1512', gloss: 0.6 }, eye: { color: '#0c0a0c', gloss: 0.97 } };
export function paint(name, u, up, side, p) {
  if (name === 'eye') return 'eye';
  if (name === 'belly' || name === 'mouth') return 'pale';
  const spot = Math.sin(p[0] * 37 + 2 * Math.sin(p[2] * 21)) * Math.sin(p[2] * 41 + 2 * Math.sin(p[0] * 17)), grain = 1 + 0.07 * Math.sin(p[0] * 150) * Math.sin(p[2] * 140 + p[1] * 90);
  if (name === 'claw' || name === 'pinch') return name === 'pinch' && u > 0.55 ? ['dark', 1.3] : ['red', grain * (1 + 0.12 * spot + 0.25 * clamp(-up))];
  if (name === 'tip') return u > 0.72 ? ['dark', 1.2] : ['red', 1.15];
  if (name === 'shell') { const x = Math.abs(p[0]), groove = Math.exp(-(((x - 0.13 - 0.5 * (p[2] - 0.02) ** 2) / 0.016) ** 2)) * clamp(1 - Math.abs(p[2] + 0.02) / 0.2); return ['red', grain * (0.95 + 0.14 * spot - 0.45 * groove + 0.18 * ease(clamp((0.32 - p[1]) / 0.08)))]; }
  return ['red', grain * (name === 'leg' ? 1.05 + 0.15 * Math.sin(u * 9) : 1)];
}
export const creature = { view: { from: [-1.9, 3.0, 7.2], to: [0.0, 0.27, 0.12], fov: 16.5, size: 1000 }, motion: { seconds: 0.8, frames: 18 }, still: 0.12, step: 0.05, fill: 0.24, build, mats, paint, base: 'red', cell: 0.0082 };
export { views } from './views.mjs';
