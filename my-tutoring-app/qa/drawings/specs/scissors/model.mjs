/** Scissors with red handles that open and close. Centimetres divided by five. */
import { Model, at, turnX, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-0.9, 5.2, 7], to: [0, 0.1, 0.1], fov: 23, size: 900 };
const steel = { color: '#aab4c2', metal: 1, gloss: 0.7 }, red = paint('#b8101f', 0.5);

export function build(t = 0) {
  const m = new Model(), open = 15 + 11 * Math.cos(2 * Math.PI * t);
  const half = (s, y, under) => m.move(at(0, y, 0).multiply(turnY(38 + s * open)).multiply(turnX(-90)), () => {
    const f = (p) => (s > 0 ? p : p.map(([x, q]) => [x, -q]).reverse()), tag = s > 0 ? 'one' : 'two';
    m.part('blade', () => { m.ext({ pts: f([[-0.35, -0.16], [0.3, -0.13], [1.75, 0.09], [1.8, 0.12], [1.2, 0.18], [0.2, 0.19], [-0.35, 0.12]]), from: 0, to: 0.05, bevel: 0.012, mat: steel, tag, over: under }); m.paint({ p: [[0.2, s * -0.075, 0.05], [1.72, s * 0.105, 0.05]], n: [0, 0, 1], mat: { color: '#e8edf5', metal: 1, gloss: 0.9 }, width: 0.02 }); });
    m.part('handle', () => { const c = [-1.28, s * -0.42], ring = Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; return [c[0] + 0.47 * Math.cos(a), c[1] + 0.31 * Math.sin(a), 0.05]; }); tube(m, ring, 0.105, red, { n: 14, loop: true, up: [0, 0, 1], tag: `ring${tag}`, over: [...(under ?? []), tag, `arm${tag}`] }); tube(m, smooth([[-0.2, 0.0, 0.05], [-0.5, s * -0.05, 0.05], [-0.85, s * -0.17, 0.05]], 10), (u) => 0.13 - 0.02 * u, red, { n: 14, flat: 0.8, up: [0, 0, 1], tag: `arm${tag}`, over: under ? [...under, tag] : [tag] }); });
  });
  half(1, 0.08); half(-1, 0.15, ['one', 'ringone', 'armone']);
  m.part('screw', () => m.move(at(0, 0.2, 0), () => { turned(m, [[0.09, 0], [0.09, 0.03], [0.06, 0.05], [0.001, 0.055]], { n: 26, mat: { color: '#7d8796', metal: 1, gloss: 0.6 }, over: ['one', 'two', 'ringone', 'ringtwo', 'armone', 'armtwo'] }); }));
  return m;
}
export const motion = { seconds: 1.8, frames: 24, build };

export const views = {
  topics: ['scissors'],
  whole: { says: 'Scissors cut paper when they close.' },
  parts: {
    says: 'Squeeze the handles, and the two blades slide past each other.',
    shows: [
      { name: 'Blades', hue: 'cyan', of: ['blade'], tells: 'They are sharp and cut the paper.', at: [0.16, 0.15, -0.39] },
      { name: 'Screw', hue: 'amber', of: ['screw'], tells: 'It joins the blades and lets them turn.', at: [-0.01, 0.22, 0.01] },
      { name: 'Handles', hue: 'pink', of: ['handle'], tells: 'They are where your fingers go.', at: [-0.17, -0.06, 0.64] },
    ],
  },
};
