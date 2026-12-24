/** A brass bell hanging in a wooden stand. It swings, and the clapper swings after it. Decimetres. */
import { Model, at, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.6, 2.0, 8], to: [0, 1.42, 0], fov: 26, size: 1000 };
const brass = { color: '#e0a83a', metal: 0.75, gloss: 0.72 }, inside = { color: '#5e421c', metal: 0.4, gloss: 0.3 }, iron = { color: '#8b919c', metal: 0.8, gloss: 0.5 }, wood = paint('#96602f', 0.35), end = paint('#7d4e25', 0.3);
const N = 40, turn = (line) => line.map(([r, y]) => Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), y, Math.max(1e-4, r) * Math.sin(a)]; }));

export function build(t) {
  const m = new Model(), swing = t === undefined ? 0 : 24 * Math.sin(2 * Math.PI * t), late = t === undefined ? 0 : 34 * Math.sin(2 * Math.PI * (t - 0.1));
  m.part('stand', () => {
    for (const s of [-1, 1]) {
      m.box({ x: [s * 1.32 - 0.12, s * 1.32 + 0.12], y: [0.16, 2.66], z: [-0.12, 0.12], bevel: 0.025, mat: wood });
      m.ext({ pts: round(rect(-0.62, 0, 0.62, 0.17), 0.06), axis: 'x', from: s * 1.32 - 0.15, to: s * 1.32 + 0.15, bevel: 0.025, mat: end });
    }
    m.box({ x: [-1.62, 1.62], y: [2.66, 2.88], z: [-0.16, 0.16], bevel: 0.03, mat: wood, tag: 'beam' });
  });
  m.part('hook', () => m.rod([0, 2.66, 0], [0, 2.52, 0], 0.05, iron));
  m.move(at(0, 2.52, 0, swing), () => {
    m.move(at(0, -0.5, 0, late - swing), () => m.part('clapper', () => {
      m.rod([0, 0, 0], [0, -0.98, 0], 0.035, iron, { tag: 'rod', over: 'mouth' });
      m.ball({ at: [0, -1.04, 0], r: 0.135, mat: iron, over: 'mouth', tag: 'ball' });
    }));
    m.part('bell', () => {
      const line = [[0.8, -1.42], [0.83, -1.4], [0.82, -1.33], [0.7, -1.16], [0.59, -0.95], [0.54, -0.7], [0.5, -0.45], [0.4, -0.28], [0.22, -0.2], [0.001, -0.18]];
      mesh(m, turn(smooth([[0.001, -0.3], [0.36, -0.36], [0.46, -0.6], [0.53, -0.95], [0.66, -1.2], [0.8, -1.42]], 14)), { mat: inside, flip: true, tag: 'mouth' });
      mesh(m, turn(smooth(line, 26)), { mat: brass, over: ['mouth', 'rod', 'ball'], tag: 'bell' });
      mesh(m, turn(smooth([[0.725, -1.17], [0.755, -1.15], [0.725, -1.12]].map(([r, y]) => [r, y]), 6)), { mat: brass, over: ['mouth', 'rod', 'ball', 'bell'] });
      const ring = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI; return [0.13 * Math.cos(a), -0.08 + 0.13 * Math.sin(a), 0]; });
      tube(m, ring, 0.04, brass, { loop: true, n: 12 });
    });
  });
  return m;
}
export const motion = { seconds: 1.6, frames: 24, build, turn: 13, slip: 4 };

export const views = {
  topics: ['a bell', 'bells', 'the bell'],
  whole: { says: 'A bell rings when it swings.' },
  parts: {
    says: 'The bell hangs from the stand. The clapper hangs inside it.',
    shows: [
      { name: 'Stand', hue: 'blue', of: ['stand'], tells: 'It holds the bell up high.', at: [-1.29, 0.05, -0.34] },
      { name: 'Hook', hue: 'pink', of: ['hook'], tells: 'It lets the bell swing.', at: [0, 2.6, 0.05], put: [70, 12] },
      { name: 'Bell', hue: 'amber', of: ['bell'], tells: 'It shakes and makes the sound.', at: [0, 1.74, 0] },
      { name: 'Clapper', hue: 'purple', of: ['clapper'], tells: 'It hits the bell.', at: [0.01, 0.92, 0.03] },
    ],
  },
  inside: {
    says: 'When the bell swings, the clapper hits its side. The metal shakes very fast, and you hear it ring.',
    shows: [
      { name: 'Clapper', hue: 'purple', of: ['clapper'], tells: 'It swings and hits the metal.', at: [-0.01, 0.97, 0.02] },
      { name: 'Hook', hue: 'pink', of: ['hook'], tells: 'It lets the bell swing.', at: [0, 2.6, 0.05] },
    ],
  },
};
