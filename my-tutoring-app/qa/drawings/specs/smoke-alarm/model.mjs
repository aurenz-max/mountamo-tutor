/** A smoke alarm on the ceiling, seen from below. Its light flashes and it sounds. Decimetres. */
import { circle } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { arc, Laid } from '../../kit/laid.mjs';
import { oval } from '../../kit/shapes.mjs';

export const view = { from: [-2.6, 1.2, 9], to: [0, -0.1, 0], fov: 25, size: 900 }, ground = false;
const shell = paint('#dcdfe2', 0.45), low = paint('#c4c9cf', 0.3), slot = paint('#1b212b', 0.05), smoke = ['#8b929d', '#a3aab4', '#767d89'].map(c => paint(c, 0));

export function build(t) {
  const m = new Laid();
  m.part('base', () => m.ext({ pts: circle(1.32, 96), from: -0.35, to: -0.08, bevel: 0.05, mat: low, crease: 60 }));
  m.part('shell', () => {
    m.ext({ pts: circle(1.22, 96), from: -0.08, to: 0.28, bevel: 0.16, mat: shell, crease: 60 });
    for (let i = 0; i < 20; i++) { const a = (i * 18 + 3), b = a + 12; m.marks([[...arc(0, 0, 0.96, a, b, 6), ...arc(0, 0, 0.72, b, a, 6)]], 0.28, slot); }
  });
  m.part('button', () => { m.ext({ pts: circle(0.42, 60), from: 0.28, to: 0.36, bevel: 0.04, mat: low, crease: 60 }); });
  m.part('light', () => { m.ball({ at: [0, 0, 0.36], r: 0.13, mat: paint('#7d0f14', 0.8), tag: 'lamp' }); m.ball({ at: [0, 0, 0.365], r: 0.15, mat: { color: '#ff2a1f', glow: 2.4, gloss: 0.5 }, over: 'lamp', noShadow: true, ...(t === undefined ? {} : { blink: 0 }) }); });
  m.part('sound', () => { for (const s of [0, 180]) [1.62, 1.92, 2.22].forEach((r, i) => m.hose({ pts: arc(0, 0, r, s - 26, s + 26, 14).map(([x, y]) => [x, y, 0]), r: 0.045, mat: { color: '#ffb52e', glow: 1, gloss: 0 }, noShadow: true, ...(t === undefined ? {} : { blink: i % 2 }) })); });
  return m;
}
export const motion = { seconds: 1, frames: 4, build };
