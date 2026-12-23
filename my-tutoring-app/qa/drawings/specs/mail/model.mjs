/** A letter in an envelope. Decimetres. */
import { Model, at, rect, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 1.6, 8.6], to: [0, 0.0, 0], fov: 22, size: 900 }, ground = false;
const white = paint('#dcdfe5', 0.12), fold = paint('#e9ebf0', 0.12), red = paint('#b5121c', 0.6), ink = paint('#2b4a86', 0.1);

export function build() {
  const m = new Model(), W = 1.3, H = 0.88;
  // Two letters: the back one shows its address and stamp, the front one its flap and seal.
  m.move(at(0.42, 0.42, -0.35, 9), () => { m.part('back', () => { m.ext({ pts: round(rect(-W, -H, W, H), 0.04), from: -0.035, to: 0.035, bevel: 0.012, mat: paint('#c9d3e2', 0.12), tag: 'env2' }); const on = (p, mat, width) => m.paint({ p: p.map(q => [...q, 0.035]), n: [0, 0, 1], mat, width }); on(rect(0.78, 0.36, 1.18, 0.78), white); on(rect(0.82, 0.4, 1.14, 0.74), paint('#d23a2e', 0.2)); on(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI + Math.PI / 2, r = i % 2 ? 0.055 : 0.13; return [0.98 + r * Math.cos(a), 0.57 + r * Math.sin(a)]; }), paint('#f0c23a', 0.2)); for (let i = 0; i < 3; i++) on(Array.from({ length: 14 }, (_, k) => [0.1 + k * 0.05, 0.72 - i * 0.1 + 0.02 * Math.sin(k * 1.5)]), ink, 0.02); }); });
  m.move(at(-0.2, -0.3, 0.25, -7), () => {
    const o = ['env2'];
    m.part('front', () => m.ext({ pts: round(rect(-W, -H, W, H), 0.04), from: -0.04, to: 0.03, bevel: 0.012, mat: white, over: o, tag: 'env' }));
    m.part('folds', () => { m.ext({ pts: [[-W + 0.02, -H + 0.02], [W - 0.02, -H + 0.02], [0.12, 0.12], [-0.12, 0.12]], from: 0.03, to: 0.045, bevel: 0.006, mat: white, over: [...o, 'env'], tag: 'low' }); m.ext({ pts: [[-W + 0.01, H - 0.01], [-0.1, -0.1], [0, -0.14], [0.1, -0.1], [W - 0.01, H - 0.01]], from: 0.045, to: 0.075, bevel: 0.012, mat: fold, over: [...o, 'env', 'low'], tag: 'flap' }); });
    m.part('seal', () => m.move(at(0, -0.08, 0.075).multiply(turnX(90)), () => { turned(m, [[0.21, 0], [0.22, 0.03], [0.19, 0.06], [0.15, 0.05], [0.001, 0.05]], { n: 60, k: (a, y) => 1 + (y < 0.055 ? 0.05 * Math.sin(5 * a + 1) + 0.02 * Math.sin(8 * a) : 0), mat: red, over: [...o, 'env', 'low', 'flap'], tag: 'seal' }); const h = Array.from({ length: 30 }, (_, i) => { const t = (i / 30) * 2 * Math.PI; return [0.0062 * 16 * Math.sin(t) ** 3, 0.0062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]; }); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: h.map(([x, y]) => m.point([x, 0.054, -y])) }], mat: paint('#e04a50', 0.5), over: ['seal', 'flap', 'env', 'low', ...o], noShadow: true }); }));
  });
  return m;
}
