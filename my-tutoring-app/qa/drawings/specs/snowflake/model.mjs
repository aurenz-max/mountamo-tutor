/** A six-armed snowflake of clear ice. Millimetres. */
import { Model, at, circle } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';

export const view = { from: [-1.6, 0.8, 8], to: [0, 0, 0], fov: 24, size: 1000 }, ground = false;
const ice = crystal('#5fcbf7');

export function build(t = 0) {
  const m = new Model(), w = 0.085, s60 = Math.sin(Math.PI / 3), c60 = 0.5;
  // Half an arm, from the middle out: two pairs of side branches that leave at 60 degrees, as ice crystals do.
  const branch = (y, l) => { const d = [s60, c60], n = [-c60, s60], k = w * 0.85; return [[w, y - 0.02], [w + d[0] * l - n[0] * k * 0, y + d[1] * l - 0.02], [w + d[0] * (l + 0.1), y + d[1] * (l + 0.1) + 0.1], [w + d[0] * l + n[0] * k * 2, y + d[1] * l + n[1] * k * 2], [w, y + 0.19]]; };
  const side = [...branch(0.62, 0.42), ...branch(1.08, 0.26), [w, 1.5]], arm = [...side, [0, 1.62], ...side.map(([x, y]) => [-x, y]).reverse()];
  m.move(at(0, 0, 0, 60 * t), () => {
    m.part('arms', () => { for (let i = 0; i < 6; i++) m.move(at(0, 0, 0, i * 60), () => m.ext({ pts: [[0.0, 0.3], [w, 0.34], ...arm, [-w, 0.34]].slice(1).map(([x, y]) => [-x, y]).reverse(), from: -0.07, to: 0.07, bevel: 0.03, mat: ice, tag: 'arm' })); });
    m.part('heart', () => m.ext({ pts: circle(0.47, 6, 0, 0, 0), from: -0.1, to: 0.1, bevel: 0.05, mat: ice, over: 'arm' }));
  });
  return m;
}
// One whole turn of one drawing: it is flat, so its sides never change, and after a whole turn its light is where it began.
export const motion = { seconds: 30, frames: 72, turn: 360, slip: 500, build: (t) => build(6 * t) };

export const views = {
  topics: ['snowflake', 'snowflakes'],
  whole: { says: 'A snowflake is a tiny crystal of ice.' },
  parts: {
    says: 'Every snowflake starts as a six-sided plate. An arm grows from each corner.',
    shows: [
      { name: 'Six arms', hue: 'cyan', of: ['arms'], tells: 'They grow out from the corners.', at: [-1.01, -0.61, -0.14] },
      { name: 'Middle', hue: 'purple', of: ['heart'], tells: 'It has six sides and grows first.', at: [0, 0, 0] },
    ],
  },
};
