/** A light bulb with a filament, switched on. Centimetres divided by three. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-1.6, 2.2, 9], to: [0, 0, 0], fov: 21, size: 800 }, ground = false;
const glass = { color: '#ffe08a', glow: 0.55, gloss: 0.9 }, brass = { color: '#c9a44a', metal: 1, gloss: 0.7 }, dark = paint('#20242c', 0.4), wire = { color: '#b9c3cf', metal: 1, gloss: 0.6 };
const bulb = smooth([[0.34, -0.55], [0.37, -0.42], [0.52, -0.1], [0.82, 0.3], [0.95, 0.72], [0.82, 1.18], [0.45, 1.47], [0.001, 1.55]], 48);

export function build() {
  const m = new Model();
  m.part('tip', () => turned(m, [[0.001, -1.42], [0.12, -1.4], [0.15, -1.34], [0.15, -1.3]], { n: 32, mat: wire, tag: 'tip' }));
  m.part('ring', () => turned(m, [[0.15, -1.33], [0.22, -1.3], [0.32, -1.18]], { n: 40, mat: dark, over: 'tip', tag: 'ring' }));
  m.part('screw', () => turned(m, Array.from({ length: 50 }, (_, i) => { const u = i / 49; return [0.335 + 0.028 * Math.sin(u * 5 * 2 * Math.PI) * (u < 0.92 ? 1 : 0), -1.2 + 0.7 * u]; }), { n: 56, mat: brass, over: ['ring', 'tip'], tag: 'screw' }));
  m.part('glass', () => turned(m, bulb, { n: 72, mat: glass, over: 'screw', tag: 'glass' }));
  return m;
}
/** One wire goes to the tip and one to the screw. Between them is the filament: a thin wire wound in a coil. */
function inside(m) {
  const S = [[-0.3, 0.72], [0.3, 0.72]];
  m.part('stem', () => turned(m, smooth([[0.16, -0.5], [0.13, -0.2], [0.09, 0.1], [0.1, 0.22], [0.001, 0.27]], 20), { n: 32, mat: { color: '#cfe0ee', gloss: 0.9 }, tag: 'stem' }));
  m.part('wires', () => { m.hose({ pts: smooth([[-0.05, -1.36, 0], [-0.05, -0.9, 0], [-0.06, 0.15, 0.1], [-0.12, 0.3, 0.05], [...S[0], 0]], 24), r: 0.02, mat: wire, over: 'stem' }); m.hose({ pts: smooth([[0.33, -0.85, 0.05], [0.16, -0.72, 0.06], [0.06, -0.45, 0.1], [0.06, 0.15, 0.1], [0.12, 0.3, 0.05], [...S[1], 0]], 24), r: 0.02, mat: wire, over: 'stem' }); });
  m.part('filament', () => coil(m, [...S[0], 0], [...S[1], 0], 0.06, 11, 0.017, { color: '#fff0b0', glow: 1.4, gloss: 0 }));
}

export const views = {
  topics: ['light bulb', 'light bulbs', 'bulb', 'bulbs', 'lightbulb', 'lightbulbs'],
  whole: { says: 'A light bulb glows when you switch it on.' },
  parts: {
    says: 'Screw the metal end into a lamp. The glass keeps the air out.',
    shows: [
      { name: 'Glass', hue: 'amber', of: ['glass'], tells: 'It lets the light out.', at: [0, 0.63, -0.03] },
      { name: 'Screw', hue: 'blue', of: ['screw'], tells: 'It twists into the lamp.', at: [0.02, -0.98, 0.04] },
      { name: 'Tip', hue: 'pink', of: ['tip'], tells: 'It touches the lamp to get electricity.', at: [0.01, -1.42, 0.02] },
    ],
  },
  inside: {
    says: 'Electricity goes up one wire, through the thin coil and down the other wire. The coil gets so hot that it glows.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Thin coil', hue: 'amber', of: ['filament'], tells: 'It gets white hot and shines.', at: [-0.17, 0.72, -0.03] },
      { name: 'Wires', hue: 'cyan', of: ['wires'], tells: 'They carry the electricity up and down.', at: [0.09, -0.61, 0.17] },
      { name: 'Glass post', hue: 'purple', of: ['stem'], tells: 'It holds the wires still.', at: [-0.13, -0.46, 0.09] },
      { name: 'Tip', hue: 'pink', of: ['tip'], tells: 'It is where electricity comes in.', at: [0.02, -1.4, 0.01] },
    ],
  },
};
