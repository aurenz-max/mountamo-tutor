/** A table lamp, switched on. Decimetres. */
import { Model, circle } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mesh, mix, smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.3, 1.9, 9], to: [0, 1.25, 0], fov: 23, size: 900 };
const china = { color: '#1a6fc0', gloss: 0.85 }, brass = { color: '#d8a834', metal: 1, gloss: 0.8 };

export function build() {
  const m = new Model(), hot = linear('#fff0b8'), warm = linear('#e8a83a');
  m.part('base', () => { turned(m, [[0.001, 0], [0.5, 0], [0.52, 0.03], [0.5, 0.08], [0.3, 0.11], [0.001, 0.12]], { n: 48, mat: brass, tag: 'foot' }); turned(m, smooth([[0.2, 0.1], [0.3, 0.16], [0.5, 0.45], [0.48, 0.75], [0.26, 1.02], [0.12, 1.16], [0.11, 1.24]], 34), { n: 56, mat: china, over: 'foot', tag: 'body' }); m.rod([0, 1.22, 0], [0, 1.6, 0], 0.05, brass, { over: 'body', tag: 'neck' }); });
  // The shade glows from the bulb inside: brightest in the middle, warmer at its edges.
  m.part('shade', () => {
    const r = (y) => 0.98 - 0.42 * ((y - 1.42) / 1.05);
    mesh(m, [1.42, 1.7, 2.0].map(y => circle(r(y) * 0.97, 60).map(([x, z]) => [x, y, z])), { mat: { color: '#fff2c4', glow: 1.1, gloss: 0 }, flip: true, over: 'neck', tag: 'inside', noShadow: true });
    turned(m, Array.from({ length: 13 }, (_, i) => { const y = 1.42 + (i / 12) * 1.05; return [r(y), y]; }), { n: 60, mat: { color: '#e8b04a', glow: 0.62, gloss: 0.05, skin: ([x, y]) => mix(warm, hot, 1.05 - 1.5 * Math.hypot(x * 0.75, (y - 1.8) * 1.1)) }, over: ['inside', 'neck', 'body'], tag: 'shade' });
    for (const [y, w] of [[1.42, 0.028], [2.47, 0.022]]) tube(m, circle(r(y), 56).map(([x, z]) => [x, y, z]), w, paint('#b5792a', 0.3), { n: 8, loop: true, up: [0, 1, 0], over: ['shade', 'inside'], tag: 'hem' });
  });
  m.part('cord', () => m.hose({ pts: smooth([[0.45, 0.04, -0.1], [0.9, 0.03, 0.1], [1.2, 0.03, -0.2], [1.6, 0.03, -0.1]], 16), r: 0.022, mat: paint('#232a38', 0.3) }));
  return m;
}

/** The bulb in its socket, and the wire that brings it electricity through the base. */
function inside(m) {
  const metal = { color: '#c3ccd8', metal: 1, gloss: 0.6 }, glass = { color: '#fff6d8', glow: 1, gloss: 0 };
  m.part('wire', () => m.hose({ pts: smooth([[0.45, 0.04, -0.1], [0.2, 0.05, -0.05], [0.02, 0.2, 0], [0, 0.6, 0], [0, 1.2, 0], [0, 1.62, 0]], 24), r: 0.022, mat: metal }));
  m.part('socket', () => turned(m, [[0.001, 1.6], [0.1, 1.6], [0.13, 1.64], [0.13, 1.8], [0.1, 1.83], [0.001, 1.83]], { n: 36, mat: metal, tag: 'socket' }));
  m.part('bulb', () => turned(m, smooth([[0.09, 1.82], [0.1, 1.88], [0.2, 2.02], [0.25, 2.16], [0.2, 2.31], [0.1, 2.38], [0.001, 2.4]], 24), { n: 44, mat: glass, over: 'socket' }));
}

export const views = {
  topics: ['table lamp', 'desk lamp', 'a lamp', 'lamps'],
  whole: { says: 'A lamp lights up a dark room.' },
  parts: {
    says: 'The base stands still. The shade makes the light soft.',
    shows: [
      { name: 'Shade', hue: 'amber', of: ['shade'], tells: 'It makes the bright light soft.', at: [0.18, 2.47, -0.02] },
      { name: 'Neck', hue: 'pink', of: [(s) => s.tag === 'neck'], tells: 'It holds up the bulb and shade.', at: [0, 1.26, 0.01] },
      { name: 'Base', hue: 'blue', of: [(s) => s.tag === 'body'], tells: 'It is heavy, so the lamp stands.', at: [0, 0.59, 0.01] },
      { name: 'Foot', hue: 'purple', of: [(s) => s.tag === 'foot'], tells: 'It sits flat on the table.', at: [0.34, 0.03, 0.05] },
      { name: 'Cord', hue: 'cyan', of: ['cord'], tells: 'It goes to the plug in the wall.', at: [0.96, -0.01, -0.08] },
    ],
  },
  inside: {
    says: 'Electricity comes along the wire, up through the base, to the bulb. The bulb gets hot and shines.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Bulb', hue: 'amber', of: ['bulb'], tells: 'It shines when electricity runs through it.', at: [0.05, 1.83, 0.03] },
      { name: 'Socket', hue: 'purple', of: ['socket'], tells: 'It holds the bulb.', at: [0.02, 1.71, 0] },
      { name: 'Wire', hue: 'cyan', of: ['wire', 'cord'], tells: 'It brings electricity to the bulb.', at: [1, 0.03, 0.04] },
    ],
  },
};
