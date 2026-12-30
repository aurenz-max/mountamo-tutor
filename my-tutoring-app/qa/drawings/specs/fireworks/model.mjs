/** Fireworks: three bursts of sparks, each with bright tips that droop as they fall. */
import { Laid, facing } from '../../kit/laid.mjs';
import { ease } from '../../kit/parts.mjs';

export const view = facing(0, { up: 0, side: 0, far: 11, size: 640 }), ground = false;
const BURSTS = [[-0.95, 0.75, 1.45, 18, ['#ff5a7a', '#ffd0d8'], 0], [1.2, 0.95, 1.05, 14, ['#5ac8ff', '#dff5ff'], 0.36], [0.55, -0.95, 1.2, 16, ['#ffc53a', '#fff2c4'], 0.68]];

export function build(t) {
  const m = new Laid();
  for (const [x, y, R, n, [color, hot], late] of BURSTS) {
    const u = t === undefined ? 0.75 : (t + 1 - late) % 1, grow = 0.12 + 0.88 * ease(Math.min(1, u * 1.9)), fade = u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4, tail = u < 0.35 ? 0.2 : 0.2 + (u - 0.35) * 1.1;
    m.part('sparks', () => { for (const [k, off, c, w] of [[1, 0, color, 0.045], [0.6, 0.5, hot, 0.035]]) for (let i = 0; i < n; i++) { const a = ((i + off) / n) * 6.28318, r = R * k * grow, p = (q) => [x + r * q * Math.cos(a), y + r * q * Math.sin(a) - 0.2 * k * (q * grow) ** 2 * u, 0]; m.hose({ pts: [0, 0.33, 0.66, 1].map(q => p(tail + (1 - tail) * q)), r: Math.max(0.004, w * fade), mat: { color: c, glow: 1.4, gloss: 0 }, noShadow: true }); m.ball({ at: p(1.04), r: Math.max(0.006, w * 1.6 * fade), mat: { color: hot, glow: 2, gloss: 0 }, noShadow: true }); } });
  }
  return m;
}
export const motion = { seconds: 3, frames: 24, build, slip: 3 };
