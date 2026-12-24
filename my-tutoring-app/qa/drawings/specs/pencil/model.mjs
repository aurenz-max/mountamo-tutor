/** A yellow pencil with a pink rubber. Centimetres times two. */
import { Model, at, turnY, unit } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, seen, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 4.6, 7.2], to: [0, 0.2, 0], fov: 26, size: 1000 };
const yellow = paint('#dc9a06', 0.5), wood = paint('#d2a56b', 0.15), lead = paint('#23262e', 0.35), rubber = paint('#d8687e', 0.15), tin = { color: '#a8b2bf', metal: 1, gloss: 0.75 };

export function build() {
  const m = new Model(), R = 0.2, hex = (r, y) => Array.from({ length: 6 }, (_, i) => { const a = ((i + 0.5) / 6) * 2 * Math.PI; return [r * Math.cos(a), y, r * Math.sin(a)]; });
  m.move(at(0.1, R, 0, 0).multiply(turnY(24)).multiply(at(0, 0, 0, 90)), () => {
    const side = (a, b, mat, o) => { const p = a.map((_, i) => [a[i], b[i], b[(i + 1) % 6], a[(i + 1) % 6]]); m.keep({ faces: p.map(q => { const c = unit([q[0][0] + q[3][0], 0, q[0][2] + q[3][2]]), g = q.map(e => m.point(e)); return { kind: 'cap', holes: [], p: g, n: m.dir(c) }; }), mat, ...o }); };
    m.part('body', () => side(hex(R, 1.35), hex(R, -1.5), yellow, { tag: 'body' }));
    // The point: the wood is cut back in a cone.
    m.part('point', () => {
      turned(m, [[R * 0.98, 1.3], [R * 0.93, 1.42], [0.06, 1.97]], { n: 40, mat: wood, over: 'body', tag: 'wood' });
      turned(m, [[0.065, 1.95], [0.02, 2.13], [0.001, 2.15]], { n: 24, mat: lead, over: ['wood', 'body'] });
    });
    m.part('end', () => { turned(m, smooth([[0.001, -2.0], [0.13, -1.99], [0.185, -1.93], [0.19, -1.8], [0.19, -1.6]], 16), { n: 36, mat: rubber, tag: 'rubber' }); turned(m, [[0.2, -1.68], [0.212, -1.66], [0.2, -1.63], [0.2, -1.59], [0.212, -1.57], [0.2, -1.54], [0.2, -1.45], [0.212, -1.43], [0.2, -1.4], [0.2, -1.36], [0.212, -1.34], [0.2, -1.31]], { n: 40, mat: tin, over: ['rubber', 'body'] }); });
  });
  return m;
}

/** The lead runs the whole length. The far half of the wood shows how it lies in its groove. */
function inside(m) {
  m.move(at(0.1, 0.2, 0, 0).multiply(turnY(24)).multiply(at(0, 0, 0, 90)), () => {
    m.part('wood', () => mesh(m, [-1.5, -0.5, 0.5, 1.35, 1.95].map((y, i) => Array.from({ length: 15 }, (_, j) => { const a = Math.PI * 0.62 + (j / 14) * Math.PI, r = i === 4 ? 0.07 : 0.185; return [r * Math.cos(a), y, r * Math.sin(a)]; })), { mat: wood, ring: false, tag: 'half' }));
    m.part('lead', () => { m.rod([0, -1.5, 0], [0, 1.95, 0], 0.062, lead, { n: 24, over: 'half', tag: 'core' }); turned(m, [[0.062, 1.95], [0.02, 2.13], [0.001, 2.15]], { n: 24, mat: lead, over: ['half', 'core'] }); });
  });
}

export const views = {
  topics: ['a pencil', 'pencils'],
  whole: { says: 'A pencil writes, and its other end rubs out.' },
  parts: {
    says: 'The dark point writes. The eraser rubs out mistakes.',
    shows: [
      { name: 'Point', hue: 'cyan', of: [(s) => s.part === 'point' && s.tag !== 'wood'], tells: 'It leaves a dark line.', at: [-1.81, 0.2, 0.85] },
      { name: 'Wood', hue: 'orange', of: [(s) => s.tag === 'wood'], tells: 'It holds the lead so it won\u2019t snap.', at: [-1.21, 0.23, 0.62] },
      { name: 'Paint', hue: 'amber', of: ['body'], tells: 'It keeps the wood smooth.', at: [-0.77, -0.09, -0.04] },
      { name: 'Metal band', hue: 'blue', of: [(s) => s.part === 'end' && s.tag !== 'rubber'], tells: 'It holds the eraser on.', at: [1.58, 0.23, -0.61] },
      { name: 'Eraser', hue: 'pink', of: [(s) => s.tag === 'rubber'], tells: 'It rubs out mistakes.', at: [1.89, 0.23, -0.77] },
    ],
  },
  inside: {
    says: 'A long thin stick of lead runs right through the wood. Sharpening cuts the wood away to show more.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Lead', hue: 'cyan', of: ['lead'], tells: 'It rubs off on paper and leaves lines.', at: [-1.63, -0.01, 0.47] },
      { name: 'Wood', hue: 'orange', of: ['wood'], tells: 'It wraps round the lead.', at: [1.08, 0.45, 0.18] },
      { name: 'Eraser', hue: 'pink', of: [(s) => s.tag === 'rubber'], tells: 'It rubs out mistakes.', at: [1.85, 0.23, -0.78] },
    ],
  },
};
