/** A chick a few days old, all yellow down, walking to the left. Drawn at about eight times life size. */
import { Body, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, mix } from '../../kit/legs.mjs';

const DOWN = 0.6, STRIDE = 0.24;
function leg(b, t, side, dy) {
  t = ((t % 1) + 1) % 1;
  const s = clamp((t - DOWN) / (1 - DOWN)), air = t >= DOWN, x = air ? mix(STRIDE / 2, -STRIDE / 2, ease(s)) : mix(-STRIDE / 2, STRIDE / 2, t / DOWN), roll = air ? Math.sin(Math.PI * s ** 0.7) : ease(clamp((t / DOWN - 0.8) / 0.2)) * 0.45;
  const z = side * 0.105, foot = [0.0 + x, 0.026 + (air ? 0.085 * Math.sin(Math.PI * s) : 0.03 * roll)], hip = [0.05, 0.34 + dy], heel = joint(hip, foot, 0.16, 0.19, 1);
  b.tube('down', [[hip[0], hip[1] + 0.03, side * 0.1, 0.1, 0.075], [heel[0], heel[1] + 0.025, z, 0.036, 0.034]], { k: 0.05 });
  b.tube('leg', [[heel[0], heel[1], z, 0.022, 0.021], [mix(heel[0], foot[0], 0.5), mix(heel[1], foot[1], 0.5), z, 0.0165, 0.016], [foot[0], foot[1], z, 0.019, 0.018]], { k: 0.012 });
  for (const [a, l] of [[-0.5, 0.115], [0, 0.145], [0.5, 0.115], [Math.PI - 0.2, 0.06]]) {
    const c = Math.cos(a), n = Math.sin(a) * (1 - 0.6 * (air ? roll : 0)), low = roll * (c > 0 ? 0.75 : -0.3), P = (q, h) => [foot[0] - l * q * c * Math.cos(low), Math.max(0.011, foot[1] - 0.008 + h - l * q * Math.sin(low)), z + l * q * n * side];
    b.tube('leg', [[...P(0, 0), 0.015, 0.015], [...P(0.5, 0.005), 0.013, 0.013], [...P(0.9, 0), 0.01, 0.01]], { k: 0.01 });
    b.tube('claw', [[...P(0.92, 0), 0.007, 0.007], [...P(1.12, -0.01), 0.003, 0.003]], { k: 0.004 });
  }
}

export function build(t = 0) {
  const b = new Body(), dy = 0.012 * Math.cos(2 * TAU * (t + 0.1)), rock = 0.012 * Math.sin(TAU * t);
  b.tube('down', [[-0.2, 0.5 + dy, 0, 0.17, 0.17], [-0.06, 0.46 + dy, rock, 0.225, 0.225], [0.12, 0.47 + dy, rock, 0.215, 0.215], [0.26, 0.52 + dy, rock, 0.13, 0.14], [0.35, 0.565 + dy, rock, 0.045, 0.06]], { k: 0.06, steps: 9 });
  const nod = 0.022 * Math.cos(2 * TAU * (t - 0.1)), h = (f, u, z = 0) => [-0.26 - f - nod, 0.8 + dy * 0.4 + u, z];
  b.tube('down', [[-0.18, 0.6 + dy, 0, 0.15, 0.15], [-0.22 - nod * 0.5, 0.71 + dy * 0.7, 0, 0.13, 0.13]], { k: 0.08 });
  b.tube('head', [[...h(-0.02, 0.0), 0.152, 0.148], [...h(0.05, 0.0), 0.138, 0.132]], { k: 0.05 });
  b.tube('beak', [[...h(0.175, -0.02), 0.032, 0.034], [...h(0.225, -0.032), 0.019, 0.021], [...h(0.262, -0.047), 0.005, 0.006]], { k: 0.014, steps: 6 });
  b.tube('beak', [[...h(0.17, -0.046), 0.017, 0.025], [...h(0.23, -0.056), 0.006, 0.01]], { k: 0.005 });
  for (const s of [1, -1]) {
    b.tube('beak', [[...h(0.2, -0.014, s * 0.0165), 0.003, 0.004]], { k: 0.003, cut: true });
    b.eye('eye', b.outside(h(0.075, 0.022, s * 0.06), [-0.42, 0.05, s * 0.9], -0.014), 0.026);
    leg(b, t - (s > 0 ? 0 : 0.5), s, dy);
    const flap = 0.02 * Math.sin(2 * TAU * t);
    b.tube('wing', [[-0.12, 0.53 + dy, s * 0.2 + rock, 0.06, 0.034], [0.03, 0.5 + dy, s * (0.225 + flap * 0.4) + rock, 0.075, 0.034], [0.17, 0.475 + dy, s * (0.225 + flap) + rock, 0.045, 0.024], [0.235, 0.47 + dy, s * (0.215 + flap) + rock, 0.015, 0.012]], { k: 0.022, steps: 7 });
  }
  return b;
}

export const mats = { down: { color: '#c7992e', gloss: 0.06 }, beak: { color: '#b9703a', gloss: 0.4 }, leg: { color: '#bd7a45', gloss: 0.35 }, claw: { color: '#6b4a34', gloss: 0.4 }, eye: { color: '#0a0706', gloss: 0.96 } };
/** Down: soft short tufts all over, deeper gold on the crown and back. */
const tuft = (p) => 1 + 0.09 * hair(p[0] * 2.6 + p[2] * 0.7, p[1] * 2.6 + p[2] * 0.9) + 0.07 * Math.sin(p[0] * 130 + 30 * p[1]) * Math.sin(p[1] * 90 + 50 * p[2]);
export function paint(name, u, up, side, p) {
  if (name === 'eye' || name === 'beak' || name === 'leg' || name === 'claw') return name;
  const crown = name === 'head' ? ease(clamp((p[1] - 0.82) / 0.12)) : ease(clamp((p[1] - 0.56) / 0.1)) * clamp((p[0] + 0.1) / 0.1);
  return ['down', tuft(p) * (name === 'wing' ? 0.92 + 0.12 * up : 1) * (1 - 0.18 * crown) * (1 + 0.12 * clamp((0.4 - p[1]) / 0.1))];
}
export const creature = { view: { from: [-4.6, 1.8, 6.6], to: [-0.02, 0.47, 0], fov: 9, size: 1000 }, motion: { seconds: 0.55, frames: 18 }, still: 0.3, step: 0.05, fill: 0.24, build, mats, paint, base: 'down', cell: 0.0062 };
export { views } from './views.mjs';
