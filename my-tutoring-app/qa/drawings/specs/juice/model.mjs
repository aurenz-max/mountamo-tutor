/** A glass of orange juice with a straw. Centimetres times four. */
import { Model, add, at, circle, round, sub } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 3.0, 8], to: [0, 1.25, 0], fov: 24, size: 900 };
const juice = { color: '#dc7c06', gloss: 0.4, glow: 0.1 };

export function build() {
  const m = new Model(), wall = (y) => 0.6 + 0.16 * (y / 2.1), full = 1.66, red = paint('#b8101f', 0.4), white = paint('#dfe3ea', 0.4);
  m.part('juice', () => turned(m, [[0.001, 0.15], [0.55, 0.15], [0.585, 0.2], ...Array.from({ length: 12 }, (_, i) => { const y = 0.25 + (i / 11) * (full - 0.25); return [wall(y) - 0.04, y]; })], { n: 60, mat: juice, tag: 'juice' }));
  m.part('top', () => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(wall(full) - 0.04, 60).map(([x, z]) => [x, full, z]).reverse() }], mat: paint('#ee9f1c', 0.5), over: 'juice', tag: 'top' }));
  m.part('straw', () => { const a = [0.12, full, 0.02], b = [0.5, 2.55, -0.08], c = [0.98, 2.86, -0.02], pt = (u) => (u < 0.66 ? add(a, sub(b, a), u / 0.66) : add(b, sub(c, b), (u - 0.66) / 0.34)); for (let i = 0; i < 12; i++) tube(m, [pt(i / 12), pt((i + 0.5) / 12), pt((i + 1) / 12)], 0.06, i % 2 ? red : white, { n: 14, ends: i === 11, over: ['top', 'juice', ...(i ? [`s${i - 1}`] : [])], tag: `s${i}` }); });
  // An orange slice sits on the rim.
  m.part('glass', () => {
    turned(m, smooth([[0.001, 0], [0.55, 0], [0.61, 0.04], [0.615, 0.13], [0.6, 0.17]], 12), { n: 60, mat: { color: '#5b97c0', gloss: 1 }, over: 'juice', tag: 'foot' });
    const o = { over: ['juice', 'top', 'foot', ...Array.from({ length: 12 }, (_, i) => `s${i}`)], noShadow: true };
    tube(m, circle(wall(2.1), 60).map(([x, z]) => [x, 2.1, z]), 0.022, { color: '#cfe6f5', gloss: 1 }, { n: 10, loop: true, up: [0, 1, 0], over: ['juice', 'top'], tag: 'rim', noShadow: true });
    for (const s of [-1, 1]) m.hose({ pts: Array.from({ length: 6 }, (_, i) => { const y = 0.12 + (i / 5) * 1.96; return [s * wall(y) * 0.997, y, 0.06]; }), r: 0.012, mat: { color: '#a9d3ec', gloss: 1 }, ...o });
    const on = (a, y) => [wall(y) * 1.004 * Math.sin(a), y, wall(y) * 1.004 * Math.cos(a)], shine = { color: '#ffffff', glow: 0.8, gloss: 0 };
    decal(m, [[-0.86, 0.4], [-0.72, 0.36], [-0.68, 1.1], [-0.68, 1.95], [-0.86, 1.95], [-0.88, 1.1]], [-0.77, 1.15], on, shine, o); decal(m, [[-0.58, 0.9], [-0.53, 0.88], [-0.5, 1.5], [-0.5, 1.95], [-0.56, 1.95]], [-0.54, 1.45], on, shine, o);
    m.move(at(-0.7, 2.2, 0.12, 8), () => { m.ext({ pts: circle(0.36, 40), from: -0.045, to: 0.045, bevel: 0.015, mat: paint('#dc6c08', 0.4), over: [...o.over, 'rim'], tag: 'slice' }); m.paint({ p: circle(0.31, 36).map(q => [...q, 0.045]), n: [0, 0, 1], mat: paint('#efdcae', 0.2) }); for (let k = 0; k < 8; k++) { const c = ((k + 0.5) / 8) * 2 * Math.PI, w = Math.PI / 8 - 0.06; m.paint({ p: round([[0.04 * Math.cos(c), 0.04 * Math.sin(c)], ...Array.from({ length: 5 }, (_, i) => { const a = c - w + (i / 4) * 2 * w; return [0.275 * Math.cos(a), 0.275 * Math.sin(a)]; })], 0.02).map(q => [...q, 0.045]), n: [0, 0, 1], mat: paint('#e8860e', 0.5) }); } });
  });
  return m;
}

export const views = {
  topics: ['orange juice', 'glass of juice', 'fruit juice'],
  whole: { says: 'Juice is squeezed out of fruit.' },
  parts: {
    says: 'Suck on the straw, and the juice comes up.',
    shows: [
      { name: 'Straw', hue: 'pink', of: ['straw'], tells: 'It is an empty tube.', at: [0.71, 2.68, -0.08] },
      { name: 'Orange slice', hue: 'orange', of: [(s) => s.tag === 'slice'], tells: 'It shows which fruit was squeezed.', at: [-0.7, 2.2, 0.12] },
      { name: 'Juice', hue: 'amber', of: ['juice', 'top'], tells: 'It came out of oranges.', at: [0.09, 0.51, 0.17] },
      { name: 'Glass', hue: 'cyan', of: ['glass'], tells: 'It is clear, so you can see in.', at: [0.03, 0.04, 0.48] },
    ],
  },
};
