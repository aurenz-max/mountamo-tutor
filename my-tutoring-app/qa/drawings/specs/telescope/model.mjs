/** A lens telescope on a tripod. Decimetres divided by four. */
import { at, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.4, 9.6], to: [-0.1, 1.45, 0], fov: 24, size: 900 };
const white = paint('#dfe4ec', 0.6), black = paint('#262c38', 0.5), steel = { color: '#b0b9c5', metal: 1, gloss: 0.7 }, UP = 32;

export function build() {
  const m = new Model();
  m.part('legs', () => { for (const [x, z, t] of [[0.15, -0.8, 'l0'], [-0.75, 0.42, 'l1'], [0.85, 0.42, 'l2']]) { m.rod([0, 1.66, 0], [x * 0.55, 1.66 * 0.45, z * 0.55], 0.055, black, { tag: t, over: t === 'l0' ? undefined : 'l0' }); m.rod([x * 0.53, 1.66 * 0.47, z * 0.53], [x, 0.02, z], 0.036, steel, { tag: `${t}b`, over: t === 'l0' ? 'l0' : ['l0', 'l0b', t] }); } turned(m, [[0.12, 1.6], [0.14, 1.64], [0.14, 1.74], [0.1, 1.78], [0.001, 1.78]], { n: 32, mat: black, over: ['l0', 'l1', 'l2'], tag: 'hub' }); m.rod([0, 1.74, 0], [0, 1.95, 0], 0.05, steel, { over: ['hub'], tag: 'neck' }); });
  const o = ['l0', 'l1', 'l2', 'hub', 'neck'];
  // Along the tube: the big lens end is up and to the left, the eyepiece down and to the right.
  m.move(at(0, 2.02, 0).multiply(at(0, 0, 0, 90 - UP)), () => {
    m.part('tube', () => turned(m, [[0.001, -0.98], [0.19, -0.98], [0.2, -0.95], [0.2, 1.3]], { n: 56, mat: white, over: o, tag: 'tube' }));
    m.part('hood', () => { turned(m, [[0.2, 1.2], [0.25, 1.22], [0.25, 1.68], [0.22, 1.7]], { n: 56, mat: black, over: [...o, 'tube'], tag: 'hood' }); m.keep({ faces: [{ kind: 'cap', holes: [], n: m.dir([0, 1, 0]), p: circle(0.22, 40).map(([x, z]) => m.point([x, 1.69, z])).reverse() }], mat: { color: '#5bb8e8', gloss: 1 }, over: ['hood', 'tube'], tag: 'glass' }); });
    m.part('rings', () => { for (const y of [-0.3, 0.3]) turned(m, [[0.2, y - 0.05], [0.23, y - 0.05], [0.23, y + 0.05], [0.2, y + 0.05]], { n: 48, mat: black, over: [...o, 'tube'] }); });
    m.part('focus', () => { turned(m, [[0.001, -1.42], [0.11, -1.42], [0.11, -0.97]], { n: 40, mat: steel, over: [...o, 'tube'], tag: 'draw' }); m.rod([0, -1.12, 0.08], [0, -1.12, 0.24], 0.075, black, { over: [...o, 'draw', 'tube'], bevel: 0.01 }); });
    m.part('eyepiece', () => turned(m, [[0.001, -1.72], [0.1, -1.72], [0.12, -1.68], [0.085, -1.5], [0.085, -1.42]], { n: 40, mat: black, over: [...o, 'draw', 'tube'], tag: 'eye' }));
    m.part('finder', () => m.move(at(0.3, 0, 0), () => turned(m, [[0.001, -0.3], [0.045, -0.3], [0.05, 0.05], [0.07, 0.12], [0.07, 0.3], [0.001, 0.3]], { n: 28, mat: black, over: [...o, 'tube'], tag: 'finder' })));
  });
  return m;
}
/** Light from a star comes in side by side. The big lens bends it to a point, and the small lens makes it ready for the eye. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.6), lens = (y, r, t, part) => m.part(part, () => turned(m, smooth([[0.001, y - t], [r * 0.7, y - t * 0.55], [r, y], [r * 0.7, y + t * 0.55], [0.001, y + t]], 20), { n: 48, mat: pale, noShadow: true }));
  m.move(at(0, 2.02, 0).multiply(at(0, 0, 0, 90 - UP)), () => {
    m.part('light', () => { for (const s of [-1, -0.5, 0.5, 1]) m.hose({ pts: [[s * 0.16, 2.1, 0], [s * 0.16, 1.32, 0], [0, -1.28, 0], [-s * 0.026, -1.56, 0], [-s * 0.026, -1.95, 0]], r: 0.013, mat: { color: '#ffe48a', glow: 1, gloss: 0 }, noShadow: true }); });
    lens(1.32, 0.19, 0.06, 'big lens'); lens(-1.56, 0.11, 0.045, 'small lens');
  });
}

export const views = {
  topics: ['telescope', 'telescopes'],
  whole: { says: 'A telescope makes far things look near.' },
  parts: {
    says: 'Point the big end at the sky. Put your eye to the small end.',
    shows: [
      { name: 'Big lens end', hue: 'pink', of: ['hood'], tells: 'It lets lots of light in.', at: [-1.23, 2.79, 0.02] },
      { name: 'Tube', hue: 'blue', of: ['tube', 'rings'], tells: 'It keeps other light out.', at: [-0.24, 2.18, -0.09] },
      { name: 'Finder', hue: 'orange', of: ['finder'], tells: 'It helps you point the right way.', at: [0.04, 2.35, -0.02] },
      { name: 'Focus knob', hue: 'amber', of: ['focus'], tells: 'It makes the picture sharp.', at: [1.09, 1.33, 0.09] },
      { name: 'Eyepiece', hue: 'purple', of: ['eyepiece'], tells: 'It is where you put your eye.', at: [1.39, 1.15, 0] },
      { name: 'Legs', hue: 'cyan', of: ['legs'], tells: 'They keep the telescope still.', at: [0.02, 1.5, -0.04] },
    ],
  },
  inside: {
    says: 'The big lens gathers light and bends it to a point. The small lens makes the picture look big.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Big lens', hue: 'pink', of: ['big lens'], tells: 'It gathers light from far away.', at: [-1.12, 2.72, 0] },
      { name: 'Light', hue: 'amber', of: ['light'], tells: 'It bends when it goes through glass.', at: [0.47, 1.72, 0.05] },
      { name: 'Small lens', hue: 'purple', of: ['small lens'], tells: 'It makes the picture bigger.', at: [1.28, 1.13, 0] },
    ],
  },
};
