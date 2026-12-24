/** An orange and half an orange. Decimetres times two and a half. */
import { Model, at, circle, round, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 3.2, 8], to: [0, 0.74, 0.1], fov: 24, size: 900 };
const peel = { color: '#d8690a', gloss: 0.4 }, pith = paint('#ead7a8', 0.1), flesh = paint('#d05f04', 0.5), wet = paint('#ec9420', 0.6);

export function build() {
  const m = new Model(), R = 0.84, skin = (a, v) => 1 + 0.006 * Math.sin(a * 41 + Math.sin(v * 37) * 3) * Math.sin(v * 43);
  m.move(at(-0.55, 0.82, -0.25, 16), () => {
    m.part('orange', () => mesh(m, Array.from({ length: 45 }, (_, i) => { const v = (i / 44) * Math.PI, dip = 0.05 * Math.exp(-((v / 0.2) ** 2)); return Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 2 * Math.PI, r = R * skin(a, v) - dip; return [r * Math.sin(v) * Math.cos(a), r * 0.97 * Math.cos(v), r * Math.sin(v) * Math.sin(a)]; }); }), { mat: peel, tag: 'whole' }));
    m.part('stalk', () => m.ext({ pts: Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * 2 * Math.PI, r = i % 2 ? 0.035 : 0.09; return [r * Math.cos(a), r * Math.sin(a)]; }), axis: 'y', from: 0.755, to: 0.79, mat: paint('#4a7a22', 0.2), over: 'whole' }));
  });
  // The half faces the child: ten segments inside the white pith.
  m.move(at(0.82, 0.7, 0.62).multiply(turnY(-16)).multiply(turnX(-26)), () => {
    m.part('half', () => { mesh(m, Array.from({ length: 23 }, (_, i) => { const v = (i / 22) * (Math.PI / 2); return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI, r = 0.74; return [r * Math.sin(v) * Math.cos(a), r * Math.sin(v) * Math.sin(a), -r * 0.95 * Math.cos(v)]; }); }), { mat: peel, over: 'whole', tag: 'cup' });
      m.keep({ faces: [{ kind: 'cap', holes: [], p: circle(0.74, 64).map(([x, y]) => m.point([x, y, 0])), n: m.dir([0, 0, 1]) }], mat: pith, over: ['whole', 'cup'], tag: 'face' });
      const K = 10;
      for (let k = 0; k < K; k++) { const c = ((k + 0.5) / K) * 2 * Math.PI, w = Math.PI / K - 0.045, seg = (r0, r1, q) => round([[r0 * Math.cos(c), r0 * Math.sin(c)], ...Array.from({ length: 7 }, (_, i) => { const a = c - w * q + (i / 6) * 2 * w * q; return [r1 * Math.cos(a), r1 * Math.sin(a)]; })], 0.05); m.paint({ p: seg(0.07, 0.64, 1).map(q => [...q, 0]), n: [0, 0, 1], mat: flesh }); for (let i = 0; i < 6; i++) { const a = c + (((i * 0.618) % 1) - 0.5) * w * 1.3, r = 0.27 + 0.055 * i; m.paint({ p: [[r * Math.cos(a), r * Math.sin(a), 0], [(r + 0.08) * Math.cos(a), (r + 0.08) * Math.sin(a), 0]], n: [0, 0, 1], mat: wet, width: 0.028, opacity: 0.7 }); } } });
  });
  return m;
}
export { views } from './views.mjs';
