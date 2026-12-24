/** A steel combination wrench. Decimetres times two. */
import { Model, at, circle, rad, rect, round, turnX, turnY } from '../../kit/solids.mjs';

export const view = { from: [-1.6, 5.4, 6.4], to: [0, 0.1, 0], fov: 25, size: 1000 };
const steel = { color: '#9aa4b2', metal: 1, gloss: 0.62 }, dark = { color: '#6b7482', metal: 1, gloss: 0.5 };

export function build() {
  const m = new Model();
  m.move(turnY(24).multiply(turnX(-90)), () => {
    m.part('handle', () => { m.ext({ pts: [[-1.05, -0.17], [1.0, -0.13], [1.0, 0.13], [-1.05, 0.17]], from: 0.05, to: 0.19, bevel: 0.035, mat: steel, tag: 'bar' }); m.paint({ p: round(rect(-0.75, -0.065, 0.72, 0.065), 0.06).map(q => [...q, 0.19]), n: [0, 0, 1], mat: dark }); });
    // The open jaw, turned 15 degrees as on a real wrench.
    m.part('jaw', () => m.move(at(-1.42, 0, 0, 15), () => { const out = Array.from({ length: 29 }, (_, i) => { const a = rad(152) - (i / 28) * rad(304); return [0.52 * Math.cos(a) , 0.5 * Math.sin(a)]; }).filter(([x]) => x > -0.47); const gap = [[-0.44, -0.21], [0.03, -0.21], [0.13, -0.12], [0.13, 0.12], [0.03, 0.21], [-0.44, 0.21]]; m.ext({ pts: [...gap, ...out].slice().reverse(), from: 0, to: 0.24, bevel: 0.04, mat: steel, over: 'bar' }); }));
    m.part('ring', () => { const hole = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * 2 * Math.PI, r = i % 2 ? 0.2 : 0.24; return [1.32 + r * Math.cos(a), r * Math.sin(a)]; }); m.ext({ pts: circle(0.4, 48, 1.32, 0), holes: [hole], from: 0, to: 0.24, bevel: 0.03, mat: steel, over: 'bar' }); });
  });
  return m;
}

export const views = {
  topics: ['a wrench', 'wrenches', 'spanner'],
  whole: { says: 'A wrench turns nuts and bolts.' },
  parts: {
    says: 'Fit an end on the bolt and turn the handle.',
    shows: [
      { name: 'Open end', hue: 'pink', of: ['jaw'], tells: 'It slides on from the side.', at: [-1, 0.2, 0.55] },
      { name: 'Handle', hue: 'blue', of: ['handle'], tells: 'It is long, so turning is easy.', at: [-0.59, -0.09, 0.04] },
      { name: 'Ring end', hue: 'amber', of: ['ring'], tells: 'It goes right round the bolt.', at: [1.39, 0.01, -0.4] },
    ],
  },
};
