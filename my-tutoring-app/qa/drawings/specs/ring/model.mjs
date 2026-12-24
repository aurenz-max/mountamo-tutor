/** A gold ring with a blue stone, standing up. Centimetres. */
import { Model, at, turnY } from '../../kit/solids.mjs';
import { crystal } from '../../kit/materials.mjs';
import { mesh, tube } from '../../kit/shapes.mjs';

export const view = { from: [-2.4, 3.0, 8], to: [0, 1.35, 0], fov: 22, size: 1000 };
const gold = { color: '#e2a93a', metal: 0.85, gloss: 0.72 };

export function build() {
  const m = new Model(), R = 0.98, C = 1.08;
  m.move(turnY(-18), () => {
    m.part('band', () => mesh(m, Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * 2 * Math.PI, k = 1 + 0.35 * Math.max(0, Math.sin(a)) ** 3; return Array.from({ length: 20 }, (_, j) => { const b = (j / 20) * 2 * Math.PI, r = R + 0.085 * Math.cos(b); return [r * Math.cos(a), C + r * Math.sin(a), 0.17 * k * Math.sin(b)]; }); }), { mat: gold, loop: true, tag: 'band' }));
    m.part('setting', () => { m.lathe({ line: [[0.13, C + R + 0.04], [0.2, C + R + 0.1], [0.34, C + R + 0.26]], n: 40, mat: gold, over: 'band', tag: 'seat' }); });
    m.part('stone', () => {
      const y = C + R + 0.27, blue = { color: '#1f6fe0', gloss: 0.95, metal: 0.25 }, faces = [], P = (r, h, i, n = 8, o = 0) => { const a = ((i + o) / n) * 2 * Math.PI; return m.point([r * Math.cos(a), y + h, r * Math.sin(a)]); };
      const flat = (p) => { const u = p[1].map((v, k) => v - p[0][k]), v = p[2].map((w, k) => w - p[0][k]); let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...n), mid = p[0].map((_, k) => p.reduce((s, q) => s + q[k], 0) / p.length), c = m.point([0, y, 0]), side = n.reduce((s, q, k) => s + q * (mid[k] - c[k]), 0) < 0 ? -1 : 1; faces.push({ kind: 'cap', p, holes: [], n: n.map(q => (q * side) / l) }); };
      for (let i = 0; i < 8; i++) {
        flat([P(0.44, 0, i), P(0.44, 0, i + 1), P(0.37, 0.15, i, 8, 0.5)]);
        flat([P(0.44, 0, i + 1), P(0.37, 0.15, i, 8, 0.5), P(0.37, 0.15, i + 1, 8, 0.5)]);
        flat([P(0.37, 0.15, i, 8, 0.5), P(0.37, 0.15, i + 1, 8, 0.5), P(0.24, 0.24, i + 1)]);
        flat([P(0.24, 0.24, i), P(0.24, 0.24, i + 1), P(0.37, 0.15, i, 8, 0.5)]);
        flat([P(0.44, 0, i), P(0.44, 0, i + 1), P(0.18, -0.2, i + 1), P(0.18, -0.2, i)]);
      }
      flat(Array.from({ length: 8 }, (_, i) => P(0.24, 0.24, i)));
      m.keep({ faces, mat: blue, over: ['seat', 'band'], tag: 'stone' });
      for (let i = 0; i < 4; i++) { const a = (i / 4 + 0.125) * 2 * Math.PI, p = (r, h) => [r * Math.cos(a), y + h, r * Math.sin(a)]; if (Math.sin(a) < 0) continue; tube(m, [p(0.3, -0.12), p(0.43, 0), p(0.42, 0.09), p(0.36, 0.17)], 0.04, gold, { n: 10, over: ['stone', 'seat'] }); }
    });
  });
  return m;
}

export const views = {
  topics: ['gold ring', 'wedding ring', 'jewelry', 'finger ring'],
  whole: { says: 'A ring goes on your finger.' },
  parts: {
    says: 'Little claws hold the stone on the band.',
    shows: [
      { name: 'Stone', hue: 'cyan', of: [(s) => s.tag === 'stone'], tells: 'It is cut flat on every side to sparkle.', at: [-0.01, 2.35, 0.01] },
      { name: 'Claws', hue: 'pink', of: ['setting', 'stone'], tells: 'They hold the stone on tight.', at: [-0.3, 2.46, 0.04] },
      { name: 'Band', hue: 'amber', of: ['band'], tells: 'It goes round your finger.', at: [-0.43, 0.25, 0.04] },
    ],
  },
};
