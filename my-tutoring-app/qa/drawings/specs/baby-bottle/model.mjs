/** A baby's bottle. */
import { rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(1.9, { up: 0.9, side: 1.3 });

export function build() {
  const m = new Laid(), blue = paint('#2f86d0', 0.55);
  m.part('bottle', () => { m.lathe({ line: smooth([[0.6, 0], [0.72, 0.06], [0.74, 0.4], [0.7, 1.1], [0.7, 1.5], [0.74, 2.0], [0.72, 2.3]], 34), n: 60, mat: paint('#eceae2', 0.65) }); m.lathe({ line: smooth([[0.725, 2.28], [0.7, 2.55], [0.6, 2.72]], 8), n: 60, mat: { color: '#9cc4dc', gloss: 0.9 } }); });
  m.part('marks', () => { const on = (u, y) => { const r = 0.735 - 0.035 * Math.exp(-(((y - 1.25) / 0.45) ** 2)); return [r * 1.012 * Math.sin(u), y, r * 1.012 * Math.cos(u)]; }; for (let i = 0; i < 7; i++) m.hose({ pts: Array.from({ length: 6 }, (_, k) => on(0.3 - k * (i % 2 ? 0.05 : 0.09), 0.4 + i * 0.27)), r: 0.022, mat: blue, noShadow: true }); });
  m.part('ring', () => { m.lathe({ line: [[0.68, 2.62], [0.7, 2.66], [0.7, 2.96], [0.64, 3.02], [0.4, 3.04]], n: 60, mat: blue }); for (let i = 0; i < 14; i++) { const a = rad(6 + i * 13); m.hose({ pts: [2.7, 2.93].map(y => [0.705 * Math.cos(a), y, 0.705 * Math.sin(a)]), r: 0.014, mat: paint('#1a5fa0', 0.4), noShadow: true }); } });
  m.part('teat', () => m.lathe({ line: smooth([[0.44, 3.03], [0.4, 3.15], [0.22, 3.3], [0.17, 3.48], [0.2, 3.62], [0.14, 3.76], [0.001, 3.8]], 26), n: 44, mat: paint('#d99a5a', 0.55) }));
  return m;
}
