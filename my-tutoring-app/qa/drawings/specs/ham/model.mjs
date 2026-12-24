/** A baked ham with a slice cut. Decimetres. */
import { Model, at, circle, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, oval, seen, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-2.2, 3.2, 7.8], to: [0.02, 0.62, 0.05], fov: 24, size: 850 };
const glaze = { color: '#a8481c', gloss: 0.65 }, fat = paint('#ecd8be', 0.3), meat = paint('#d9808a', 0.3), pale = paint('#e8a4a8', 0.3), bone = paint('#e8dfc8', 0.3), dish = { color: '#d5dbe3', gloss: 0.7 };

export function build() {
  const m = new Model(), disc = (rs, y, tag, over) => rs.forEach(([a, b, mat, dx = 0, dz = 0], i) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(1, 56).map(([x, z]) => { const q = 1 + 0.03 * Math.sin(3 * Math.atan2(z, x) + 1); return m.point([dx + a * x * q, y + i * 0.002, dz + b * z * q]); }).reverse() }], mat, over: [...over, ...rs.slice(0, i).map((_, k) => `${tag}${k}`)], tag: `${tag}${i}`, noShadow: true }));
  m.part('dish', () => mesh(m, [[0.69, 0.052], [0.96, 0.15], [1, 0.17], [1, 0.14], [0.72, 0]].reverse().map(([k, y]) => circle(1, 80).map(([x, z]) => [2.15 * k * x + 0.05, y, 1.25 * k * z])), { mat: dish, tag: 'dish' }));
  m.part('dish', () => mesh(m, [[0.7, 0.05], [0.001, 0.05]].map(([k, y]) => circle(1, 80).map(([x, z]) => [2.15 * k * x + 0.05, y, 1.25 * k * z])), { mat: { color: '#b9c2ce', gloss: 0.5 }, flip: true, over: 'dish', tag: 'dish' }));
  // The ham lies on its side: the cut end faces left and the bone sticks out on the right.
  m.move(at(0.28, 0.86, -0.12).multiply(turnY(12)).multiply(at(0, 0, 0, 90)), () => {
    m.part('bone', () => { m.rod([0, -1.75, 0], [0, -1.2, 0], 0.11, bone, { over: 'dish', tag: 'bone', n: 24 }); for (const z of [-0.09, 0.09]) oval(m, [0, -1.8, z], [0.14, 0.13, 0.13], bone, { n: 22, rows: 12, over: ['dish', 'bone'], tag: 'bone' }); });
    const line = smooth([[0.16, -1.42], [0.3, -1.36], [0.42, -1.0], [0.66, -0.45], [0.8, 0.1], [0.79, 0.6], [0.76, 0.78]], 44); m.part('ham', () => turned(m, line, { n: 72, k: (a, y) => 1 + 0.02 * Math.sin(3 * a + 1), mat: glaze, over: ['dish', 'bone'], tag: 'ham' }));
    // Cuts cross the glaze, with a clove in every diamond.
    m.part('cuts', () => { const R = (y) => line.reduce((b, q) => (Math.abs(q[1] - y) < Math.abs(b[1] - y) ? q : b))[0], pt = (a, y, e = 0.006) => { const r = R(y) * (1 + 0.02 * Math.sin(3 * a + 1)) + e; return [r * Math.cos(a), y, r * Math.sin(a)]; }; for (const s of [-1, 1]) for (let k = 0; k < 14; k++) { let run = []; const out = () => { if (run.length > 2) m.hose({ pts: run, r: 0.014, mat: paint('#6e2a0c', 0.2), over: ['ham', 'dish'], noShadow: true, tag: 'cut' }); run = []; }; for (let i = 0; i <= 26; i++) { const y = -1.0 + (i / 26) * 1.68, a = (k / 14) * 2 * Math.PI + s * y * 0.75, p = pt(a, y); if (seen(m, view, p, [Math.cos(a), 0, Math.sin(a)])) run.push(p); else out(); } out(); } });
    const o = ['dish', 'ham', 'bone', 'cut']; m.part('face', () => { m.move(at(0, 0.782, 0), () => disc([[0.765, 0.765, fat], [0.69, 0.69, meat], [0.5, 0.46, pale, -0.08, 0.08], [0.46, 0.42, meat, -0.08, 0.08], [0.15, 0.15, bone, 0.16, -0.12], [0.08, 0.08, paint('#b8685a', 0.1), 0.16, -0.12]], 0, 'f', o)); });
  });
  const o2 = ['dish', 'ham', 'bone', 'cut', ...[0, 1, 2, 3, 4, 5].map(i => `f${i}`)];
  m.part('slice', () => m.move(at(-0.98, 0.24, 0.5, 12).multiply(turnX(6)), () => { turned(m, [[0.68, -0.05], [0.7, -0.03], [0.7, 0.03], [0.68, 0.05]], { n: 56, k: (a) => 1 + 0.03 * Math.sin(3 * a + 1), mat: glaze, over: o2, tag: 'slice' }); disc([[0.68, 0.68, fat], [0.61, 0.61, meat], [0.44, 0.4, pale, -0.06, 0.06], [0.4, 0.36, meat, -0.06, 0.06], [0.13, 0.13, bone, 0.16, -0.12], [0.07, 0.07, paint('#b8685a', 0.1), 0.16, -0.12]], 0.052, 's', [...o2, 'slice']); }));
  return m;
}

export const views = {
  topics: ['baked ham', 'a ham'],
  whole: { says: 'Ham is meat from a pig.' },
  parts: {
    says: 'Ham is a leg, so there is a bone in the middle.',
    shows: [
      { name: 'Bone', hue: 'cyan', of: ['bone', (s) => s.tag === 'f4', (s) => s.tag === 'f5', (s) => s.tag === 's4', (s) => s.tag === 's5'], tells: 'It held up the leg.', at: [1.74, 1.03, 0.17] },
      { name: 'Meat', hue: 'pink', of: [(s) => s.tag === 'f1', (s) => s.tag === 'f2', (s) => s.tag === 'f3', (s) => s.tag === 's1', (s) => s.tag === 's2', (s) => s.tag === 's3'], tells: 'It is the muscle.', at: [-1.19, 0.17, 0.32] },
      { name: 'Fat', hue: 'amber', of: [(s) => s.tag === 'f0', (s) => s.tag === 's0'], tells: 'It is a soft white layer.', at: [-0.32, 0.4, 0.45] },
      { name: 'Skin', hue: 'orange', of: ['ham', 'cuts', (s) => s.tag === 'slice'], tells: 'It is brown and shiny from baking.', at: [0.49, 0.96, 0.2] },
      { name: 'Dish', hue: 'blue', of: ['dish'], tells: 'It catches the juice.', at: [1.2, 0.16, 0.3] },
    ],
  },
};
