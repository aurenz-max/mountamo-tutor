/** A wooden sled with red runners. Decimetres divided by four. */
import { Model, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-3.4, 3.4, 7.8], to: [0, 0.45, 0], fov: 23, size: 900 };
const wood = paint('#b87c3a', 0.25), red = paint('#c0141e', 0.6), rope = paint('#cdbb92', 0.05);

export function build() {
  const m = new Model(), D = 0.52;
  const runner = (s, over, tag) => m.part('runners', () => { m.hose({ pts: smooth([[1.55, 0.06, s * D], [0.6, 0.05, s * D], [-1.0, 0.05, s * D], [-1.5, 0.16, s * D], [-1.8, 0.48, s * D], [-1.78, 0.78, s * D], [-1.55, 0.84, s * D], [-1.42, 0.7, s * D]], 46), r: 0.05, mat: red, over, tag }); for (const x of [-0.95, 0.05, 1.05]) m.hose({ pts: [[x - 0.14, 0.08, s * D], [x - 0.04, 0.5, s * D * 0.9], [x + 0.04, 0.5, s * D * 0.9], [x + 0.14, 0.08, s * D]], r: 0.036, mat: red, over, tag }); });
  runner(-1, [], 'far');
  m.part('beams', () => { for (const x of [-0.95, 0.05, 1.05]) m.box({ x: [x - 0.08, x + 0.08], y: [0.5, 0.58], z: [-0.58, 0.58], bevel: 0.015, mat: wood, over: 'far', tag: 'beam' }); });
  m.part('front', () => m.rod([-1.44, 0.72, -D - 0.04], [-1.44, 0.72, D + 0.04], 0.05, wood, { over: ['far', 'beam'], tag: 'bar', n: 20 }));
  // Five boards run from front to back; each has its own grain.
  m.part('seat', () => { for (let i = 0; i < 5; i++) { const z = -0.48 + i * 0.24, e = i === 2 ? 0.1 : i % 4 ? 0.05 : 0; m.ext({ pts: round(rect(-1.32 - e, -(z + 0.1), 1.32 + e, -(z - 0.1)), 0.06), axis: 'y', from: 0.58, to: 0.66, bevel: 0.015, mat: paint(['#b87c3a', '#c28846', '#b0732f', '#c08442', '#b57836'][i], 0.25), over: ['beam', 'far', 'bar', ...(i ? [`b${i - 1}`] : [])], tag: `b${i}` }); for (const x of [-0.95, 0.05, 1.05]) m.paint({ p: circle(0.02, 10, x, -z).map(([a, b]) => [a, 0.66, -b]), n: [0, 1, 0], mat: paint('#5a3412', 0.3) }); } });
  runner(1, ['far', 'beam', 'bar', ...Array.from({ length: 5 }, (_, i) => `b${i}`)], 'near');
  m.part('rope', () => tube(m, smooth([[-1.46, 0.74, -D + 0.05], [-1.9, 0.5, -0.4], [-2.2, 0.08, -0.05], [-2.32, 0.05, 0.3], [-2.05, 0.12, 0.6], [-1.75, 0.45, 0.62], [-1.46, 0.74, D - 0.05]], 40), 0.028, rope, { n: 10, up: [0, 1, 0], over: ['bar', 'far', 'near'] }));
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
export const views = {
  whole: { says: 'A sled slides down snowy hills.' },
  parts: {
    says: 'You sit on the seat. The smooth runners slide on the snow.',
    shows: [
      { name: 'Runners', hue: 'cyan', of: ['runners'], at: [0.5, 0.05, 0.57], tells: 'They are smooth, so they slide.' },
      { name: 'Seat', hue: 'orange', of: ['seat', 'beams', 'front'], at: [0.4, 0.66, 0], tells: 'It is where you sit.' },
      { name: 'Rope', hue: 'purple', of: ['rope'], at: [-2.32, 0.06, 0.3], tells: 'It is for pulling the sled.' },
    ],
  },
};
