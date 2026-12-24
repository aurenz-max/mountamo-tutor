/** A red crayon and the line it has drawn. Centimetres. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 4.4, 7.2], to: [-0.1, 0.24, 0.12], fov: 25, size: 950 };
const wax = paint('#c4141e', 0.4), paper = paint('#d8303a', 0.12), dark = paint('#3a0a10', 0.1);

export function build() {
  const m = new Model(), R = 0.27;
  m.part('line', () => tube(m, smooth([[-1.5, 0.004, -0.42], [-2.1, 0.004, -0.2], [-1.7, 0.004, 0.25], [-2.0, 0.004, 0.62], [-1.3, 0.004, 0.75], [-0.9, 0.004, 1.15], [-0.2, 0.004, 0.85], [0.3, 0.004, 1.25], [0.9, 0.004, 0.85]], 70), (u) => 0.055 + 0.012 * Math.sin(u * 60), paint('#d01c26', 0.05), { n: 8, up: [0, 1, 0], flat: 0.05, noShadow: true, tag: 'line' }));
  m.move(at(0.2, R, 0).multiply(turnY(20)).multiply(at(0, 0, 0, 90)), () => {
    const o = { over: 'line' };
    m.part('wax', () => { turned(m, [[0.001, -1.75], [0.24, -1.75], [0.26, -1.72], [0.26, -1.4]], { n: 48, mat: wax, ...o, tag: 'end' }); turned(m, [[0.26, 1.2], [0.26, 1.32], [0.2, 1.36], [0.1, 1.8], [0.08, 1.84], [0.001, 1.85]], { n: 48, mat: wax, ...o, tag: 'tip' }); });
    m.part('paper', () => turned(m, [[0.262, -1.52], [R, -1.51], [R, 1.24], [0.262, 1.25]], { n: 60, mat: paper, over: ['line', 'end', 'tip'], tag: 'paper' }));
    const on = (a, y) => [R * 1.006 * Math.cos(a), y, R * 1.006 * Math.sin(a)], w = { over: ['paper', 'end', 'tip', 'line'], noShadow: true };
    m.part('bands', () => { for (const [y, h] of [[-1.32, 0.05], [-1.18, 0.025], [1.05, 0.05], [0.91, 0.025]]) turned(m, [[R * 1.004, y - h], [R * 1.006, y], [R * 1.004, y + h]], { n: 60, mat: dark, ...w });
      const wave = Array.from({ length: 41 }, (_, i) => { const u = i / 40; return on(0.75 + 0.2 * Math.sin(u * 6 * Math.PI), -0.85 + 1.5 * u); }); tube(m, wave, 0.014, dark, { n: 6, ...w }); });
  });
  return m;
}

export const views = {
  topics: ['crayon', 'crayons'],
  whole: { says: 'A crayon draws in bright colors.' },
  parts: {
    says: 'The wax rubs off on the paper. Peel the wrapper back when it gets short.',
    shows: [
      { name: 'Wax point', hue: 'pink', of: [(s) => s.tag === 'tip'], tells: 'It rubs off and leaves color.', at: [-1.09, 0.32, 0.54] },
      { name: 'Wrapper', hue: 'blue', of: ['paper', 'bands'], tells: 'It keeps your fingers clean.', at: [-0.55, 0.07, -0.04] },
      { name: 'Flat end', hue: 'orange', of: ['wax'], tells: 'It is wax too.', at: [1.9, 0.28, -0.56] },
      { name: 'Drawn line', hue: 'cyan', of: ['line'], tells: 'It is wax left on the paper.', at: [-1.99, -0.09, 0.43] },
    ],
  },
};
