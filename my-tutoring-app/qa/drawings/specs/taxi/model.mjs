/** A taxi: the family car in yellow, with a lit sign and checks along its doors. */
import { M, paint } from '../../kit/materials.mjs';
import { rect, round } from '../../kit/solids.mjs';
import { car, motion as drive, view } from '../car/model.mjs';
import { strokes } from '../school-bus/model.mjs';
import { carInside, carParts, inside } from '../car/model.mjs';

export { view };
export const build = (t = 0) => car(t, paint('#f6b80a', 0.9), dress);
export const motion = { ...drive, build };

function dress(m) {
  const side = m.solids.find(s => s.tag === 'body'), size = 0.075;
  for (let i = 0; i < 22; i++) for (const j of [0, 1]) { const x = -0.84 + i * size, y = 0.56 + j * size; m.paint({ p: rect(x, y, x + size, y + size).map(p => [...p, 0.9]), n: [0, 0, 1], mat: (i + j) % 2 ? M.white : M.gap }, side); }
  m.part('sign', () => {
    m.box({ x: [0.22, 0.4], y: [1.46, 1.52], z: [-0.34, 0.34], bevel: 0.01, mat: M.black, over: 'cabin' });
    m.ext({ pts: round([[-0.4, 1.52], [0.4, 1.52], [0.34, 1.76], [-0.34, 1.76]], 0.05), axis: 'x', from: 0.2, to: 0.42, bevel: 0.025, mat: { color: '#fff3c4', glow: 0.9, gloss: 0.6 }, tag: 'sign', over: 'cabin' });
    const h = 0.15, wide = 3 * h * 0.95 + h * 0.6;
    for (const l of strokes('TAXI', 0, 0, h)) m.paint({ p: l.map(([x, y]) => [0.2, 1.56 + y, -wide / 2 + x]), n: [-1, 0, 0], mat: M.gap, width: 0.03 });
  });
}

// ── Views ────────────────────────────────────────────────────────────────────
export const views = {
  topics: ['taxi', 'taxi cab', 'taxicab'],
  whole: { says: 'A taxi is a car you pay to ride in.' },
  parts: { says: 'The bright sign tells you that it is a taxi.', shows: [...carParts.slice(1), { ...carParts[0] }, { name: 'Taxi sign', hue: 'orange', of: ['sign'], at: [0.21, 1.64, 0.2], put: [64, -5], tells: 'It says that this car is a taxi.' }] },
  inside: { ...carInside, build: () => { const m = build(); inside(m); return m; } },
};
