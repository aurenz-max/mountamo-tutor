/** A steel nut with six sides. Centimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 4.2, 7.2], to: [0, 0.4, 0], fov: 20, size: 850 };
const steel = paint('#929daa', 0.85), light = paint('#b9c3ce', 0.85);

export function build() {
  const m = new Model(), R = 1.25, H = 0.85, r = 0.62;
  m.part('sides', () => m.ext({ pts: Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * 2 * Math.PI + 0.2; return [R * Math.cos(a), R * Math.sin(a)]; }), axis: 'y', from: 0, to: H, bevel: 0.07, mat: steel, tag: 'side' }));
  const ring = (q, y, mat, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(q, 64).map(([x, z]) => [x, y, z]).reverse() }], mat, tag, over, noShadow: true });
  m.part('top', () => { ring(R * 0.84, H + 0.002, light, 'top', 'side'); ring(r + 0.07, H + 0.004, steel, 'lip', ['side', 'top']); });
  // The thread runs round the inside of the hole.
  m.part('hole', () => { const o = ['side', 'top', 'lip']; ring(r, H + 0.006, paint('#39424e', 0.3), 'hole', o); mesh(m, Array.from({ length: 30 }, (_, i) => Array.from({ length: 41 }, (_, j) => { const f = (j / 20 - 1) * (Math.PI / 2 - 0.04), a = 1.5 * Math.PI + 0.218 + f, y = H - (i / 29) * r * 1.0 * Math.cos(f), q = r - 0.012 * (1 + Math.sin(((H - y) / H) * 14 * Math.PI + f)); return [q * Math.cos(a), y, q * Math.sin(a)]; })), { mat: { color: '#5f6a78', gloss: 0.6, skin: ([, y]) => mix(linear('#2c343f'), linear('#8a96a4'), y / H + 0.25 * Math.sin(((H - y) / H) * 14 * Math.PI)) }, ring: false, over: [...o, 'hole'], noShadow: true }); });
  return m;
}

export const views = {
  topics: ['nut and bolt', 'nuts and bolts', 'hex nut', 'metal nut'],
  whole: { says: 'A nut holds things together with a bolt.' },
  parts: {
    says: 'The nut screws onto a bolt. A wrench turns the six flat sides.',
    shows: [
      { name: 'Flat sides', hue: 'blue', of: ['sides', 'top'], tells: 'They let a wrench hold on.', at: [-0.2, 0.08, 0.29] },
      { name: 'Threads', hue: 'pink', of: ['hole'], tells: 'They are grooves that grip the bolt.', at: [0.08, 0.74, -0.18] },
    ],
  },
};
