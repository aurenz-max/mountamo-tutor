/** A plank ramp up to a loading step, with a barrel on it. Metres. */
import { at, circle, rect, turnX, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.0, 9.4], to: [0, 0.5, 0], fov: 26, size: 950 };
const wood = paint('#b5793a', 0.25), stone = paint('#98a0ac', 0.1), oak = { color: '#8a5528', gloss: 0.3 }, iron = paint('#3a4456', 0.5), H = 0.95, X0 = -2.0, X1 = 0.95, A = Math.atan2(H, X1 - X0);

/** `t`: the barrel rolls up the slope and onto the step, waits there, and rolls back down. */
export function build(t = 0) {
  const m = new Model(), up = (d, k = 0) => [X0 + d * Math.cos(A) - k * Math.sin(A), d * Math.sin(A) + k * Math.cos(A)], L = Math.hypot(H, X1 - X0);
  m.part('step', () => { m.box({ x: [X1, 2.05], y: [0, H], z: [-0.75, 0.75], bevel: 0.03, mat: stone, tag: 'step' }); });
  m.part('ramp', () => { for (let i = 0; i < 4; i++) { const z = -0.6 + i * 0.3; m.ext({ pts: [up(0, -0.02), up(L, -0.07), up(L, 0), up(0, 0)], from: z + 0.008, to: z + 0.292, bevel: 0.01, mat: wood, over: ['step', 'leg'], tag: 'plank' }); } });
  m.part('props', () => { for (const z of [-0.5, 0.5]) for (const d of [0.62 * L, 0.88 * L]) { const [x, y] = up(d, -0.08); m.box({ x: [x - 0.05, x + 0.05], y: [0, y], z: [z - 0.05, z + 0.05], bevel: 0.01, mat: oak, tag: 'leg' }); } });
  // Over the corner at the top, the barrel leans from the slope onto the flat.
  const RB = 0.4, D0 = 1.35, turnAt = RB * A, top = L + turnAt, far = top + 0.55, d = through(t, [[0.05, D0], [0.45, far], [0.6, far], [0.95, D0]]);
  const [bx, by] = d <= L ? up(d, RB) : d <= top ? [X1 - RB * Math.sin(A * (1 - (d - L) / turnAt)), H + RB * Math.cos(A * (1 - (d - L) / turnAt))] : [X1 + d - top, H + RB];
  m.part('barrel', () => m.move(at(bx, by, 0).multiply(turnX(90)), () => { const r = (y) => 0.4 - 0.32 * y * y; turned(m, [[0.001, -0.46], [r(0.48), -0.48], ...Array.from({ length: 13 }, (_, i) => { const y = -0.48 + (i / 12) * 0.96; return [r(y), y]; }), [r(0.48) - 0.03, 0.48], [r(0.48) - 0.04, 0.44], [0.001, 0.44]], { n: 60, mat: oak, over: ['plank', 'step', 'leg'], tag: 'barrel' }); for (const y of [-0.36, -0.17, 0.17, 0.36]) turned(m, [[r(y - 0.035) + 0.01, y - 0.035], [r(y + 0.035) + 0.01, y + 0.035]], { n: 60, mat: iron, over: ['barrel', 'plank', 'step', 'leg'], tag: 'hoop' }); }));
  // The boards of its lid and the cork in it show that it rolls.
  m.part('barrel', () => m.move(at(bx, by, 0, (-(d - D0) / RB) * (180 / Math.PI)), () => { const o = { over: ['barrel', 'hoop', 'plank', 'step', 'leg'], noShadow: true }; for (const y of [-0.12, 0, 0.12]) { const l = Math.sqrt(0.27 ** 2 - y * y); m.ext({ pts: rect(-l, y - 0.006, l, y + 0.006), from: 0.441, to: 0.443, mat: paint('#4a2a12', 0.1), ...o, tag: 'gap' }); } m.ext({ pts: circle(0.045, 20, 0.13, 0.06), from: 0.443, to: 0.455, mat: wood, ...o, over: [...o.over, 'gap'] }); }));
  return m;
}
export const motion = { seconds: 8, frames: 48, build };

export const views = {
  topics: ['ramp', 'ramps', 'inclined plane', 'inclined planes'],
  whole: { says: 'A ramp makes it easier to move things up.' },
  parts: {
    says: 'Lifting the barrel straight up is hard. Rolling it up the slope is longer but easier.',
    shows: [
      { name: 'Slope', hue: 'amber', of: ['ramp'], tells: 'It goes up a little at a time.', at: [-0.03, 0.64, 0.12] },
      { name: 'Barrel', hue: 'pink', of: ['barrel'], tells: 'It is heavy, so we roll it.', at: [-0.81, 0.77, 0.03] },
      { name: 'High step', hue: 'blue', of: ['step'], tells: 'It is where the barrel has to go.', at: [1.74, 0.42, 0.09] },
      { name: 'Props', hue: 'purple', of: ['props'], tells: 'They hold up the slope.', at: [0.01, -0.11, 0.04] },
    ],
  },
};
