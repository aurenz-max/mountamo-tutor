/** A sitting teddy bear with a red bow. Decimetres. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { oval, smooth, tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.7, 2.6, 8.4], to: [0, 1.22, 0], fov: 23, size: 760 };
const soft = { n: 34, rows: 16 };
const coat = paint('#7d4a1e', 0.06), light = paint('#c4945b', 0.05), black = paint('#17120f', 0.85), bow = paint('#b01022', 0.3);

export function build() {
  const m = new Model();
  m.part('body', () => { oval(m, [0, 0.8, 0], [0.72, 0.8, 0.6], coat, { tag: 'body', ...soft }); oval(m, [0, 0.78, 0.2], [0.5, 0.56, 0.46], light, { over: 'body', tag: 'tummy', ...soft }); });
  m.part('legs', () => { for (const s of [-1, 1]) m.move(at(s * 0.62, 0.32, 0.55).multiply(turnY(s * 24)), () => {
    oval(m, [0, 0, 0], [0.32, 0.32, 0.62], coat, { over: ['body', 'tummy'], tag: 'leg', ...soft });
    oval(m, [0, 0.04, 0.5], [0.33, 0.36, 0.2], coat, { over: ['leg', 'tummy'], tag: 'foot', ...soft });
    oval(m, [0, 0.04, 0.64], [0.22, 0.25, 0.08], light, { over: 'foot' });
  }); });
  m.part('arms', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.55, 1.35, 0.1], [s * 0.86, 1.05, 0.3], [s * 0.85, 0.74, 0.56]], 14), (t) => 0.2 + 0.05 * Math.sin(Math.PI * t) + 0.03 * t, coat, { over: ['body', 'tummy'], tag: 'arm' }); });
  m.part('head', () => {
    for (const s of [-1, 1]) { oval(m, [s * 0.6, 2.42, -0.06], [0.28, 0.28, 0.15], coat, { over: 'body', tag: 'ear' }); oval(m, [s * 0.6, 2.41, 0.06], [0.17, 0.17, 0.07], light, { over: 'ear', tag: 'inner' }); }
    oval(m, [0, 1.98, 0.06], [0.76, 0.66, 0.64], coat, { over: ['body', 'tummy', 'arm', 'ear', 'inner'], tag: 'head', ...soft });
    oval(m, [0, 1.8, 0.58], [0.34, 0.27, 0.25], light, { over: 'head', tag: 'muzzle', ...soft });
    oval(m, [0, 1.93, 0.79], [0.12, 0.085, 0.07], black, { over: 'muzzle' });
    for (const s of [-1, 1]) m.ball({ at: [s * 0.29, 2.12, 0.62], r: 0.072, mat: black, over: 'head' });
    m.hose({ pts: [[0, 1.85, 0.83], [0, 1.74, 0.835]], r: 0.014, mat: black, over: 'muzzle' });
    m.hose({ pts: smooth([[-0.13, 1.75, 0.79], [-0.06, 1.7, 0.82], [0, 1.74, 0.835], [0.06, 1.7, 0.82], [0.13, 1.75, 0.79]], 12), r: 0.014, mat: black, over: 'muzzle' });
  });
  m.part('bow', () => {
    for (const s of [-1, 1]) oval(m, [s * 0.24, 1.36, 0.62], [0.23, 0.15, 0.1], bow, { over: ['head', 'tummy', 'body', 'muzzle'], tag: 'loop', shape: ([x, y, z]) => [x, 1.36 + (y - 1.36) * (0.45 + 1.1 * Math.min(1, Math.abs(x) / 0.4)), z] });
    m.ball({ at: [0, 1.36, 0.68], r: 0.095, mat: bow, over: ['loop', 'head', 'tummy'] });
  });
  return m;
}
