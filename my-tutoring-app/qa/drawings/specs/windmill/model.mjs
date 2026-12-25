/** A tower windmill for grinding grain. Metres divided by six. */
import { at, circle, rect, turnY, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { flow, stepOf } from '../../kit/workings.mjs';
import { smooth, decal, turned, oval } from '../../kit/shapes.mjs';

export const view = { from: [-3.2, 2.2, 11], to: [0, 1.55, 0], fov: 24, size: 850 };
const wall = paint('#d9d3c4', 0.1), cap = paint('#7a4a26', 0.2), wood = paint('#8a5a2c', 0.2), cloth = paint('#e6e9ee', 0.1), dark = paint('#3a2a1c', 0.1);
const R = (y) => 0.72 - 0.26 * (y / 2), HUB = [0, 2.28, 0.72];

/** `loop`: the sails go round, a quarter turn at a time. */
export function build({ t = 0, loop } = {}) {
  const m = new Model(), on = (a, y) => [R(y) * 1.012 * Math.sin(a), y, R(y) * 1.012 * Math.cos(a)];
  m.part('tower', () => turned(m, [[R(0), 0], [R(1), 1], [R(2), 2]], { n: 8, mat: wall, tag: 'tower' }));
  m.part('door', () => decal(m, rect(-0.3, 0, 0.12, 0.6), [-0.09, 0.3], on, paint('#1c5fa8', 0.4), { over: 'tower' }));
  m.part('windows', () => { for (const y of [0.98, 1.42]) decal(m, rect(-0.25, y - 0.1, 0.07, y + 0.1), [-0.09, y], on, { color: '#3f8fc4', gloss: 1 }, { over: 'tower' }); });
  m.part('cap', () => turned(m, smooth([[0.54, 1.97], [0.56, 2.05], [0.5, 2.35], [0.28, 2.6], [0.001, 2.7]], 24), { n: 56, mat: cap, over: 'tower', tag: 'cap' }));
  m.part('axle', () => m.rod([0, HUB[1], 0.4], HUB, 0.075, dark, { over: ['cap', 'tower'], tag: 'axle' }));
  m.part('sails', () => m.move(at(...HUB, 24 + stepOf(t, loop, 4)), () => { for (let k = 0; k < 4; k++) m.move(at(0, 0, 0, k * 90), () => {
    const o = { over: ['tower', 'cap', 'axle', 'cloth'], noShadow: true, loop };
    m.ext({ pts: rect(0.05, 0.36, 0.42, 1.62), from: 0.02, to: 0.03, mat: cloth, over: ['tower', 'cap', 'axle'], tag: 'cloth', loop });
    m.box({ x: [-0.035, 0.045], y: [0, 1.68], z: [0.02, 0.08], bevel: 0.01, mat: wood, ...o });
    for (let i = 0; i <= 6; i++) m.box({ x: [0.02, 0.44], y: [0.35 + i * 0.21, 0.375 + i * 0.21], z: [0.035, 0.055], mat: wood, ...o });
    for (const x of [0.23, 0.42]) m.box({ x: [x - 0.01, x + 0.014], y: [0.35, 1.635], z: [0.035, 0.055], mat: wood, ...o });
  }); m.ext({ pts: circle(0.12, 32), from: 0.02, to: 0.13, bevel: 0.02, mat: dark, over: ['tower', 'cap', 'axle', 'cloth'] }); }));
  return m;
}
export const motion = { seconds: 10, frames: 24, build: (t) => build({ t, loop: 8 }) };

/** The sails turn a big gear on their own shaft. It turns the tall shaft, and that turns the top millstone on the still one. */
function inside(m, { t, turns } = {}) {
  // The small gear has fewer teeth, so it and the stone go round faster than the sails. The stone has as many grooves as it has teeth.
  const loop = turns && turns * 20;
  const pale = paint('#c3ccd8', 0.4), teeth = (r, n, d) => Array.from({ length: n * 4 }, (_, i) => { const a = (i / (n * 4)) * 2 * Math.PI, q = i % 4 < 2 ? r : r - d; return [q * Math.cos(a), q * Math.sin(a)]; });
  m.part('gears', () => { m.move(at(0, HUB[1], 0.16, stepOf(t, loop, 20)), () => m.ext({ pts: teeth(0.34, 20, 0.045), from: 0, to: 0.07, bevel: 0.008, mat: pale, tag: 'big', loop })); m.move(turnY(stepOf(t, loop, 11)), () => m.ext({ pts: teeth(0.17, 11, 0.045), axis: 'y', from: 1.95, to: 2.04, bevel: 0.008, mat: pale, over: 'big', loop })); });
  m.part('shafts', () => { m.rod([0, HUB[1], -0.2], [0, HUB[1], 0.66], 0.05, pale, { over: 'big' }); m.rod([0, 0.78, 0], [0, 1.96, 0], 0.05, pale, { tag: 'tall' }); });
  m.part('stones', () => { m.part('still stone', () => turned(m, [[0.42, 0.42], [0.44, 0.44], [0.44, 0.56], [0.42, 0.58], [0.001, 0.58]], { n: 56, mat: pale, tag: 'still' })); turned(m, [[0.42, 0.61], [0.44, 0.63], [0.44, 0.76], [0.42, 0.78], [0.001, 0.78]], { n: 56, mat: pale, over: 'still', tag: 'turning' }); for (let i = 0; i < 11; i++) m.move(turnY(i * (360 / 11) + stepOf(t, loop, 11)), () => m.box({ x: [-0.012, 0.012], y: [0.64, 0.75], z: [0.43, 0.45], mat: dark, over: 'turning', noShadow: true, loop })); });
  m.part('flour', () => { const c = []; for (let i = 0; i < 7; i++) c.push([0.42 + 0.02 * i, 0.4 - i * 0.045, 0.12]); m.hose({ pts: c, r: 0.03, mat: pale, over: 'still' }); oval(m, [0.42, 0.12, 0.2], [0.15, 0.13, 0.13], pale, { n: 28, rows: 14, tag: 'flour' }); flow(m, 'flour', [c[0], c.at(-1), [0.5, 0.06, 0.34]], { t, loop: turns && turns * 6, gap: 0.09, r: 0.03, over: ['still', 'flour'] }); });
}

export const views = {
  topics: ['windmill', 'windmills'],
  whole: { says: 'Wind turns the sails of a windmill.' },
  parts: {
    says: 'The wind pushes the four sails. The top can turn, so the sails always face the wind.',
    shows: [
      { name: 'Sails', hue: 'amber', of: ['sails'], tells: 'They go round when wind pushes them.', at: [-1.21, 1.93, 0.43] },
      { name: 'Cap', hue: 'purple', of: ['cap', 'axle'], tells: 'It turns to face the wind.', at: [-0.11, 2.39, 0.24] },
      { name: 'Tower', hue: 'blue', of: ['tower', 'windows'], tells: 'It is high, where the wind is strong.', at: [-0.24, 0.94, 0.33] },
      { name: 'Door', hue: 'pink', of: ['door'], tells: 'It is the way in.', at: [-0.06, 0.14, 0.69] },
    ],
  },
  inside: {
    says: 'The sails turn the gears. The gears turn a heavy stone, and the stone grinds grain into flour.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 10, frames: 24, build: (t) => { const m = build({ t, loop: 8 }); inside(m, { t, turns: 2 }); return m; } },
    shows: [
      { name: 'Gears', hue: 'pink', of: ['gears'], tells: 'They pass the turning on.', at: [0.05, 2.08, 0.11] },
      { name: 'Shafts', hue: 'cyan', of: ['shafts'], tells: 'They are poles that turn.', at: [-0.04, 0.84, 0.16] },
      { name: 'Turning stone', hue: 'orange', of: ['stones'], tells: 'It rolls round and crushes the grain.', at: [0.18, 0.69, 0.05] },
      { name: 'Still stone', hue: 'purple', of: ['still stone'], tells: 'It stays still at the bottom.', at: [0, 0.44, 0.01] },
      { name: 'Flour', hue: 'amber', of: ['flour'], tells: 'It is crushed grain for making bread.', at: [0.44, 0.12, 0.16] },
    ],
  },
};
