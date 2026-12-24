/** A magnifying glass. Centimetres divided by two. */
import { Model, at, circle, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.0, 2.2, 9], to: [0.42, -0.42, 0], fov: 25, size: 850 }, ground = false;
const steel = paint('#a3adba', 0.8), wood = { color: '#8a4a1c', gloss: 0.6 }, brass = paint('#c98f16', 0.7);

export function build() {
  const m = new Model(), R = 1.1;
  m.move(at(-0.1, 0.1, 0, 42), () => {
    m.part('handle', () => { m.rod([0, -R, 0], [0, -1.42, 0], 0.075, steel, { tag: 'neck', n: 24 }); m.move(at(0, -1.36, 0, 180), () => { turned(m, smooth([[0.1, 0.1], [0.15, 0.16], [0.17, 0.5], [0.2, 1.0], [0.19, 1.4], [0.12, 1.52], [0.001, 1.54]], 34), { n: 44, mat: wood, over: 'neck', tag: 'wood' }); turned(m, [[0.09, 0], [0.14, 0.02], [0.14, 0.12], [0.16, 0.14], [0.16, 0.18], [0.12, 0.2]], { n: 40, mat: brass, over: ['neck', 'wood'] }); }); });
    // The lens: pale glass, darker at its edge, with the light of a window on it.
    m.part('lens', () => { const disc = (r, z, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: circle(r, 64).map(([x, y]) => m.point([x, y, z])) }], mat, tag, over, noShadow: true }); disc(R, 0, paint('#4f94bd', 0.9), 'glass', []); disc(R * 0.93, 0.01, paint('#6fb2d6', 0.9), 'glass2', 'glass'); disc(R * 0.8, 0.02, paint('#8cc6e2', 0.9), 'glass3', ['glass', 'glass2']); });
    m.part('ring', () => tube(m, circle(R, 72).map(([x, y]) => [x, y, 0]), 0.115, steel, { n: 20, loop: true, over: ['glass', 'glass2', 'glass3', 'neck'], tag: 'ring' }));
    m.part('light', () => { const arc = (r0, r1, a0, a1) => [...Array.from({ length: 16 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / 15); return [r1 * Math.cos(a), r1 * Math.sin(a)]; }), ...Array.from({ length: 16 }, (_, i) => { const a = rad(a1 + ((a0 - a1) * i) / 15); return [r0 * Math.cos(a), r0 * Math.sin(a)]; })]; for (const p of [arc(0.68, 0.84, 78, 128), arc(0.68, 0.84, 136, 147)]) m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 0, 1]), p: p.map(([x, y]) => m.point([x, y, 0.03])) }], mat: { color: '#ffffff', glow: 0.95, gloss: 0 }, over: ['glass', 'glass2', 'glass3'], noShadow: true }); });
  });
  return m;
}

export const views = {
  topics: ['magnifying glass', 'magnifying glasses', 'magnifier'],
  whole: { says: 'A magnifying glass makes small things look big.' },
  parts: {
    says: 'Hold the handle and look through the lens.',
    shows: [
      { name: 'Lens', hue: 'cyan', of: ['lens', 'light'], tells: 'It bends light, so things look bigger.', at: [-0.13, 0.15, 0.06] },
      { name: 'Frame', hue: 'purple', of: ['ring'], tells: 'It holds the glass.', at: [-0.58, 1.04, -0.35] },
      { name: 'Handle', hue: 'orange', of: ['handle'], tells: 'It is where you hold on.', at: [1.57, -1.72, 0.26] },
    ],
  },
};
