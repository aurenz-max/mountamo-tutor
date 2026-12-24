/** A scoop of pink ice cream in a cone. Centimetres times three. */
import { Model, at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, seen, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.2, 1.7, 9], to: [0, 0.02, 0], fov: 23, size: 900 }, ground = false;
const wafer = paint('#c07c2c', 0.2), cream = { color: '#d4688a', gloss: 0.3 };

export function build() {
  const m = new Model(), N = 72, top = 0.42, tip = -1.75, R = 0.66;
  m.move(at(0, 0, 0, -9), () => {
    m.part('cone', () => {
      turned(m, [[0.02, tip], [0.05, tip + 0.02], [R * 0.5, -0.65], [R, top], [R * 0.96, top + 0.02]], { n: 56, mat: wafer, tag: 'cone' });
      // The pressed lines of the wafer run round it both ways.
      const on = (a, y) => { const r = (0.03 + (R - 0.03) * ((y - tip) / (top - tip))) * 1.004; return [r * Math.cos(a), y, r * Math.sin(a)]; };
      for (const s of [-1, 1]) for (let i = 0; i < 14; i++) { let run = []; const out = () => { if (run.length > 1) m.hose({ pts: run, r: 0.013, mat: paint('#8a521a', 0.1), over: 'cone', noShadow: true, tag: 'lines' }); run = []; }; for (let q = 0; q <= 22; q++) { const y = tip + 0.12 + (q / 22) * (top - tip - 0.14), a = (i / 14) * 2 * Math.PI + s * 2.2 * (q / 22) ** 0.8, p = on(a, y); if (seen(m, view, p, [Math.cos(a), -0.3, Math.sin(a)])) run.push(p); else out(); } out(); }
    });
    m.part('scoop', () => {
      const rough = (a, v) => 1 + 0.016 * Math.sin(5 * a + 9 * v) * Math.sin(7 * v - 3 * a) + 0.012 * Math.sin(13 * a - 17 * v + 2 * Math.sin(4 * a)) + 0.008 * Math.sin(23 * v + 6 * a);
      mesh(m, Array.from({ length: 38 }, (_, i) => { const v = (i / 37) * Math.PI * 0.93; return Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * Math.PI, skirt = v > 2.0 ? 1 : 0, r = 0.84 * rough(a, v), low = v > 2.0 ? 0.1 * Math.sin(6 * a) * (v - 2.0) : 0; return [r * Math.max(0.001, Math.sin(Math.min(v, 2.0 + (v - 2.0) * 0.55))) * Math.cos(a) * (1 + 0.06 * skirt * Math.min(1, (v - 2.0) * 3)), 0.98 + 0.84 * Math.cos(v) * rough(a, v) * (skirt ? 0.92 : 1) + low, r * Math.max(0.001, Math.sin(Math.min(v, 2.0 + (v - 2.0) * 0.55))) * Math.sin(a) * (1 + 0.06 * skirt * Math.min(1, (v - 2.0) * 3))]; }); }).reverse(), { mat: cream, over: ['cone', 'lines'], tag: 'scoop' });
    });
  });
  return m;
}

export const views = {
  topics: ['ice cream cone', 'ice cream cones', 'ice cream'],
  whole: { says: 'Lick it before it melts!' },
  parts: {
    says: 'The scoop is frozen. The cone is crisp, and you can eat it too.',
    shows: [
      { name: 'Scoop', hue: 'pink', of: ['scoop'], tells: 'It is frozen cream and melts fast.', at: [0.14, 1, 0] },
      { name: 'Cone', hue: 'amber', of: ['cone'], tells: 'It is a crisp wafer.', at: [-0.07, -0.36, 0.16] },
    ],
  },
};
