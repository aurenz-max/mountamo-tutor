/** A thermometer on a white board. Decimetres. */
import { round, rect, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';

export const view = { from: [-1.1, 1.3, 9], to: [0, 0, 0], fov: 21, size: 800 }, ground = false;
const board = paint('#dfe4ec', 0.3), ink = paint('#1c2230', 0.2), red = { color: '#d0141f', gloss: 0.6 }, clear = { color: '#a9d3ec', gloss: 1 }, blue = paint('#1b62b8', 0.4);

export function build() {
  const m = new Model(), Z = 0.17, up = (i) => -0.72 + i * 0.2;
  m.part('board', () => { m.ext({ pts: round(rect(-0.55, -1.55, 0.55, 1.55), 0.22), from: -0.08, to: 0, bevel: 0.03, mat: blue, tag: 'frame' }); m.ext({ pts: round(rect(-0.47, -1.47, 0.47, 1.47), 0.16), from: 0, to: 0.03, bevel: 0.01, mat: board, over: 'frame', tag: 'board' }); });
  m.part('marks', () => { for (let i = 0; i <= 10; i++) m.box({ x: [0.13, i % 5 ? 0.27 : 0.37], y: [up(i) - 0.012, up(i) + 0.012], z: [0.03, 0.036], mat: ink, over: ['board', 'frame'], tag: 'mark', noShadow: true }); });
  m.part('tube', () => { tube(m, [[0, -0.95, Z], [0, 0, Z], [0, 1.28, Z]], 0.085, clear, { n: 28, over: ['board', 'frame', 'mark'], tag: 'tube' }); });
  m.part('liquid', () => { tube(m, [[0, -1.0, Z + 0.09], [0, -0.4, Z + 0.09], [0, up(6), Z + 0.09]], 0.045, red, { n: 20, over: ['tube', 'board', 'frame', 'mark'], tag: 'liquid', noShadow: true }); });
  m.part('bulb', () => m.ball({ at: [0, -1.12, Z + 0.02], r: 0.2, mat: red, over: ['tube', 'board', 'frame', 'liquid', 'mark'] }));
  return m;
}

export const views = {
  topics: ['thermometer', 'thermometers', 'measuring temperature', 'measure temperature'],
  whole: { says: 'A thermometer tells you how hot or cold it is.' },
  parts: {
    says: 'Heat makes the red liquid get bigger, so it climbs the tube. When it is cold, it goes back down.',
    shows: [
      { name: 'Glass tube', hue: 'cyan', of: ['tube'], tells: 'It is very thin inside.', at: [0.01, 0.61, 0.11] },
      { name: 'Red liquid', hue: 'pink', of: ['liquid'], tells: 'It goes up when it gets warm.', at: [-0.01, -0.81, 0.34] },
      { name: 'Bulb', hue: 'orange', of: ['bulb'], tells: 'It holds most of the liquid.', at: [0, -1.13, 0.19] },
      { name: 'Marks', hue: 'purple', of: ['marks'], tells: 'They tell you how hot it is.', at: [0.13, -0.69, 0.16] },
      { name: 'Board', hue: 'blue', of: ['board'], tells: 'It holds the glass still.', at: [-0.29, 1.29, -0.23] },
    ],
  },
};
