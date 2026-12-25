/** An ice cube melts into a puddle. Centimetres times three, as the ice cube in the library. */
import { circle } from '../kit/solids.mjs';
import { paint, crystal } from '../kit/materials.mjs';
import { dice } from '../kit/parts.mjs';
import { Laid, ellipse } from '../kit/laid.mjs';

export const view = { from: [-3.4, 4.2, 7.4], to: [0, 0.8, 0], fov: 24, size: 850 };

export function build(t = 0) {
  const m = new Laid(), rnd = dice(9), left = Math.max(0.1, 1 - (t / 0.93) ** 1.35), white = { color: '#ffffff', glow: 0.6, gloss: 0 };
  // The ice that is gone is the water that is there. Its corners go first, and it sinks faster than it narrows.
  const S = 0.95 * left ** 0.42, high = 1.9 * left ** 0.72, r = Math.min(S, high / 2) * (0.21 + 0.7 * t), wide = 0.62 + 1.5 * (1 - left) ** 0.55, z = S;
  m.part('water', () => m.ext({ pts: ellipse(0.05 * wide, 0, wide, 0.83 * wide, 60).map(([x, y]) => { const a = Math.atan2(y, x), k = 1 + 0.07 * Math.sin(3 * a) + 0.04 * Math.sin(5 * a + 1); return [x * k, y * k]; }), axis: 'y', from: 0, to: 0.04, bevel: 0.015, mat: { color: '#2b88bd', gloss: 0.9 }, crease: 80 }));
  m.part('ice', () => {
    m.box({ x: [-S, S], y: [0.04, 0.04 + high], z: [-z, z], r, bevel: r * 0.8, mat: crystal('#8fdcff'), noShadow: t > 0.89, when: [0, 0.93] });
    const X = (S - r * 0.8) / 0.76, Y = (y) => 0.04 + r + ((y - 0.24) / 1.46) * (high - 2 * r);
    for (let i = 0; i < 14; i++) { const q = (0.025 + 0.02 * (i % 4)) * left ** 0.4, x = (-0.6 + rnd() * 1.2) * X, y = Y(0.4 + rnd() * 1.1); m.paint({ p: circle(q, 14, x, y).map(c => [...c, z]), n: [0, 0, 1], mat: paint('#ffffff', 0.4), opacity: 0.5 }); }
    m.lines([[[-0.62 * X, Y(0.95)], [-0.62 * X, Y(1.6)], [-0.2 * X, Y(1.6)]]], z, 0.09 * left ** 0.4, white);
  });
  return m;
}
export const motion = { seconds: 7, frames: 42, build, turn: 20, slip: 1.6, once: true };
/** What the lesson says: the whole change, and each step from its share of the time on. */
export const says = "An ice cube melts into water.";
export const steps = [
  [0, "Ice is hard and cold."],
  [0.14, "It warms up and starts to melt."],
  [0.55, "The ice gets smaller, and there is more water."],
  [0.93, "All the ice has turned into water."],
];
