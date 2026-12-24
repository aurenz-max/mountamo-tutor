/** A blue recycling bin on wheels. Metres times two. */
import { Model, at, rad, rect, round, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 3.6, 8.2], to: [0, 1.05, 0], fov: 22, size: 800 };
const blue = paint('#155fae', 0.4), lid = paint('#1a6cc4', 0.45), black = paint('#23272e', 0.35), white = paint('#e4e9f0', 0.3);

export function build() {
  const m = new Model(), W = (y) => 0.52 + 0.14 * (y / 1.9), B = -0.62, F = (y) => 0.42 + 0.22 * (y / 1.9);
  m.part('wheels', () => { m.rod([-0.62, 0.2, B + 0.1], [0.62, 0.2, B + 0.1], 0.04, black, { tag: 'axle' }); for (const s of [1, -1]) m.move(at(s * 0.62, 0.2, B + 0.1).multiply(at(0, 0, 0, 90)), () => turned(m, [[0.05, -0.07], [0.18, -0.07], [0.2, -0.05], [0.2, 0.05], [0.18, 0.07], [0.05, 0.07]], { n: 40, mat: black, tag: 'wheel' })); });
  // The bin widens towards the top; each level is a rounded box outline.
  m.part('bin', () => { const ring = (y, k = 0) => { const w = W(y) + k, f = F(y) + k, b = -B + k; return round(rect(-w, -b, w, f), 0.1).map(([x, z]) => [x, y, z]); }; mesh(m, [0.05, 0.08, 0.7, 1.3, 1.78, 1.8].map((y, i) => ring(y, i ? 0 : -0.03)), { mat: blue, over: ['axle', 'wheel'], tag: 'bin' }); mesh(m, [1.72, 1.74, 1.88, 1.9].map((y, i) => ring(y, i % 3 ? 0.055 : 0.02)), { mat: blue, over: ['bin', 'wheel'], tag: 'collar' }); });
  m.part('lid', () => { m.ext({ pts: [[B - 0.12, 1.9], [0.78, 1.9], [0.76, 1.96], [0.4, 2.08], [-0.5, 2.12], [B - 0.1, 2.04]].map(([z, y]) => [-z, y]).reverse(), axis: 'x', from: -0.76, to: 0.76, bevel: 0.035, mat: lid, over: ['bin', 'collar'], tag: 'lid' }); });
  m.part('handle', () => { m.rod([-0.6, 1.98, B - 0.2], [0.6, 1.98, B - 0.2], 0.045, black, { tag: 'bar' }); });
  m.solids.find(s => s.tag === 'lid').over = ['bin', 'collar', 'bar'];
  // Three arrows chase each other round a triangle.
  m.part('arrows', () => { const on = (x, y) => [x, y, F(y) + 0.006], C = [0, 0.98]; for (let k = 0; k < 3; k++) { const turn = ([x, y]) => { const a = rad(-120 * k), c = Math.cos(a), s = Math.sin(a); return on(C[0] + x * c - y * s, C[1] + x * s + y * c); }; const p = [[-0.2, 0.06], [-0.075, 0.28], [0.075, 0.28], [0.15, 0.15], [0.21, 0.185], [0.17, -0.02], [-0.03, 0.045], [0.035, 0.083], [-0.005, 0.155], [-0.09, -0.005]].map(([x, y]) => [x, y + 0.03]); m.keep({ faces: [{ kind: 'cap', holes: [], n: unit([0, -0.11, 1]), p: p.map(turn).reverse() }], mat: white, over: 'bin', noShadow: true }); } });
  return m;
}

export const views = {
  topics: ['recycling bin', 'recycling bins', 'recycle bin'],
  whole: { says: 'Things in this bin get made into new things.' },
  parts: {
    says: 'Lift the lid and drop it in. Tip the bin back to roll it away.',
    shows: [
      { name: 'Lid', hue: 'cyan', of: ['lid'], tells: 'It lifts up and keeps rain out.', at: [-0.34, 1.94, -0.12] },
      { name: 'Arrows', hue: 'amber', of: ['arrows'], tells: 'They mean we use it again.', at: [0.11, 1.08, 0.55] },
      { name: 'Bin', hue: 'blue', of: ['bin'], tells: 'It holds paper, cans and bottles.', at: [-0.28, 1.23, -0.08] },
      { name: 'Wheels', hue: 'purple', of: ['wheels'], tells: 'They make a heavy bin easy to move.', at: [-0.58, 0.01, -0.69] },
    ],
  },
};
