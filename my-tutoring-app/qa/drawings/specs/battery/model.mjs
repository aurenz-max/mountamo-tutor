/** A C battery standing on its flat end. Centimetres divided by two. */
import { rect, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { decal, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.4, 2.6, 8.4], to: [0, 1.28, 0], fov: 21, size: 800 };
const gold = paint('#d8a02c', 0.7), black = paint('#1d222c', 0.6), steel = { color: '#b9c3cf', metal: 1, gloss: 0.8 }, white = paint('#eef2f7', 0.4), R = 0.56, H = 2.45;

export function build() {
  const m = new Model(), wall = (y0, y1, mat, tag, over) => turned(m, [[R, y0], [R, y1]], { n: 72, mat, tag, over });
  m.part('minus', () => turned(m, [[0.001, 0], [0.46, 0], [0.53, 0.03], [R - 0.01, 0.08]], { n: 72, mat: steel, tag: 'minus' }));
  m.part('body', () => wall(0.07, 1.62, black, 'body', 'minus'));
  m.part('top', () => { wall(1.62, H - 0.08, gold, 'top', ['body', 'minus']); turned(m, [[R, H - 0.08], [R - 0.03, H - 0.02], [0.42, H], [0.001, H]], { n: 72, mat: gold, over: ['top', 'body'], tag: 'rim' }); });
  m.part('plus', () => turned(m, [[0.2, H], [0.2, H + 0.13], [0.17, H + 0.17], [0.001, H + 0.18]], { n: 48, mat: steel, over: ['rim', 'top'], tag: 'plus' }));
  const on = (a, y) => [R * 1.004 * Math.sin(a), y, R * 1.004 * Math.cos(a)], C = -0.16;
  m.part('signs', () => { const put = (p, y) => decal(m, p.map(([x, v]) => [C + x, y + v]), [C, y], on, white, { over: ['body', 'top', 'minus'], noShadow: true }), a = 0.08, b = 0.17, w = 0.3; put([[-w, -a], [-a / R, -a], [-a / R, -b], [a / R, -b], [a / R, -a], [w, -a], [w, a], [a / R, a], [a / R, b], [-a / R, b], [-a / R, a], [-w, a]], 1.93); put(rect(-w, -a, w, a), 0.42); });
  return m;
}
/** An alkaline battery, each layer cut lower than the one inside it: dark paste, then zinc, then a metal pin up the middle. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.4), cup = (r, y1, part, over) => m.part(part, () => turned(m, [[r - 0.02, 0.1], [r, 0.12], [r, y1 - 0.03], [r - 0.02, y1], [0.001, y1]], { n: 64, mat: pale, over, tag: part }));
  m.part('pin', () => m.rod([0, 0.1, 0], [0, 2.2, 0], 0.055, steel, { tag: 'pin' }));
  cup(0.32, 1.72, 'zinc', []); cup(0.5, 1.12, 'paste', ['zinc', 'pin']);
  m.solids.find(s => s.tag === 'pin').over = 'zinc';
}

export const views = {
  topics: ['battery', 'batteries'],
  whole: { says: 'A battery makes toys and flashlights work.' },
  parts: {
    says: 'One end is plus and one end is minus. Both must touch metal, or the toy will not work.',
    shows: [
      { name: 'Plus end', hue: 'pink', of: ['plus'], tells: 'It is the end with the bump.', at: [0.04, 2.54, 0.01] },
      { name: 'Signs', hue: 'cyan', of: ['signs'], tells: 'They show which way round it goes.', at: [-0.07, 1.92, 0.44] },
      { name: 'Case', hue: 'amber', of: ['body', 'top'], tells: 'It keeps everything in.', at: [-0.02, 1.08, 0.1] },
      { name: 'Minus end', hue: 'purple', of: ['minus'], tells: 'It is flat.', at: [0.06, -0.13, 0.03] },
    ],
  },
  inside: {
    says: 'The paste and the zinc change slowly when they work together. That pushes electricity round and round.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Plus end', hue: 'pink', of: ['plus'], tells: 'It is joined to the dark paste.', at: [0.04, 2.54, 0.01] },
      { name: 'Metal pin', hue: 'cyan', of: ['pin'], tells: 'It carries electricity to the flat end.', at: [0, 1.26, -0.02] },
      { name: 'Zinc', hue: 'purple', of: ['zinc'], tells: 'It is a soft gray metal.', at: [0.2, 1.55, -0.03] },
      { name: 'Dark paste', hue: 'amber', of: ['paste'], tells: 'It takes in what the zinc gives.', at: [-0.01, 0.48, 0.04] },
    ],
  },
};
