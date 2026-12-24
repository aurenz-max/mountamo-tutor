/** Three ears of wheat. Centimetres divided by three. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, oval } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.9, { up: 0.6, side: 0.8 }), ground = false;

export function build() {
  const m = new Laid(), gold = ['#d49a2c', '#c4861c', '#e0ae48'].map(c => paint(c, 0.3)), stalk = paint('#b08a34', 0.3);
  const ear = (deg, x, h, z) => m.move(at(x, 0, z, deg), () => {
    m.part('stalk', () => m.hose({ pts: [[0, 0, 0], [0.02, h * 0.5, 0], [0, h + 1.2, 0]], r: 0.045, mat: stalk }));
    m.part('ear', () => { for (let i = 0; i < 8; i++) { const y = h + i * 0.21, k = 1 - 0.045 * i; for (const s of [-1, 1]) { m.hose({ pts: [[s * 0.18, y + 0.2, 0], [s * 0.34, y + 0.75, 0], [s * 0.42, y + 1.2, 0]], r: 0.012, mat: gold[2], noShadow: true }); m.move(at(s * 0.14 * k, y, 0, -s * 30), () => oval(m, [0, 0.17, 0], [0.105 * k, 0.21 * k, 0.1], gold[i % 2], { n: 18, rows: 12 })); } m.move(at(0, y + 0.1, 0.11), () => oval(m, [0, 0.16, 0], [0.1 * k, 0.2 * k, 0.08], gold[2], { n: 18, rows: 12 })); } m.move(at(0, h + 1.68, 0), () => oval(m, [0, 0.12, 0.03], [0.08, 0.19, 0.08], gold[1], { n: 18, rows: 12 })); });
  });
  m.part('leaf', () => { for (const s of [-1, 1]) tube(m, smooth([[s * 0.03, 0.75, 0], [s * 0.45, 1.15, 0.05], [s * 1.0, 1.1, 0.1], [s * 1.35, 0.75, 0.1]], 16), (t) => 0.02 + 0.1 * Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.03)), paint('#a8923a', 0.2), { flat: 0.2, up: [0, 0, 1], n: 12 }); });
  ear(20, -0.02, 1.7, -0.15); ear(-20, 0.02, 1.7, -0.1); ear(0, 0, 2.0, 0.1);
  return m;
}
