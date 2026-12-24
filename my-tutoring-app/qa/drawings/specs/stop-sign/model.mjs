/** A real stop sign: a 30-inch aluminium octagon with a white border, bolted to a drilled steel post. */
import { Model, circle, rect, turnY } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';

export const view = { from: [-1.6, 1.5, 6.2], to: [0, 1.32, 0], fov: 30, size: 1000 };
const red = paint('#b8121f', 0.5), white = paint('#f1f4f8', 0.4), octagon = (r) => circle(r / Math.cos(Math.PI / 8), 8, 0, 0, Math.PI / 8);
// Letters as strokes on a 1-wide, 1.45-high grid, in the narrow highway style.
const LETTERS = {
  S: [[0.95, 1.12], [0.9, 1.33], [0.7, 1.45], [0.3, 1.45], [0.1, 1.33], [0.05, 1.1], [0.12, 0.9], [0.3, 0.79], [0.7, 0.67], [0.88, 0.56], [0.95, 0.36], [0.9, 0.12], [0.7, 0], [0.3, 0], [0.1, 0.12], [0.05, 0.33]],
  T: [[0.0, 1.45], [1, 1.45], null, [0.5, 1.45], [0.5, 0]],
  O: [[0.3, 0], [0.7, 0], [0.92, 0.14], [0.96, 0.4], [0.96, 1.05], [0.92, 1.31], [0.7, 1.45], [0.3, 1.45], [0.08, 1.31], [0.04, 1.05], [0.04, 0.4], [0.08, 0.14], [0.3, 0]],
  P: [[0.08, 0], [0.08, 1.45], [0.7, 1.45], [0.92, 1.32], [0.96, 1.08], [0.92, 0.84], [0.7, 0.7], [0.08, 0.7]],
};

export function build() {
  const m = new Model(), R = 0.62, y = 2.0;
  m.move(turnY(-6), () => {
    m.part('post', () => {
      m.ext({ pts: rect(-0.045, 0, 0.045, 2.5), from: -0.12, to: -0.03, bevel: 0.008, mat: M.steel });
      for (let i = 0; i < 24; i++) m.paint({ p: circle(0.013, 12, 0, 0.09 + i * 0.1).map(q => [...q, -0.03]), n: [0, 0, 1], mat: M.gap });
    });
    m.part('sign', () => {
      m.ext({ pts: octagon(R).map(q => [q[0], q[1] + y]), from: -0.03, to: 0, bevel: 0.006, mat: white });
      m.paint({ p: octagon(R - 0.045).map(q => [q[0], q[1] + y, 0]), n: [0, 0, 1], mat: red });
      const w = 0.2, gap = 0.058, size = 0.27, x0 = -(4 * w + 3 * gap) / 2;
      [...'STOP'].forEach((c, i) => {
        const lines = LETTERS[c].reduce((a, p) => { if (p) a.at(-1).push(p); else a.push([]); return a; }, [[]]);
        for (const l of lines) m.paint({ p: l.map(q => [x0 + i * (w + gap) + q[0] * w, y + (q[1] - 0.725) * size, 0]), n: [0, 0, 1], mat: white, width: 0.058, curve: c === 'S' || c === 'O' });
      });
      for (const dy of [0.42, -0.42]) m.move(turnY(0), () => m.ext({ pts: circle(0.02, 6, 0, y + dy), from: 0, to: 0.014, bevel: 0.004, mat: M.worn }));
    });
  });
  return m;
}

const face = (s) => s.part === 'sign' && !s.on;

export const views = {
  topics: ['stop sign', 'stop signs', 'traffic sign', 'road sign'],
  whole: { says: 'A stop sign tells drivers to stop.' },
  parts: {
    says: 'The sign has eight sides, so drivers know it from far away.',
    shows: [
      { name: 'Sign', hue: 'blue', of: [face], tells: 'It has eight straight sides.', at: [-0.01, 1.99, 0] },
      { name: 'Post', hue: 'amber', of: ['post'], tells: 'It holds the sign up high.', at: [0, 0.72, -0.06] },
    ],
  },
};
