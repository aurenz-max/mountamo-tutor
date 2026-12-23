/** A yellow flashlight, switched on. Decimetres times two. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.6, 2.6, 7.4], to: [0.05, 0.42, 0], fov: 23, size: 950 };
const yellow = paint('#dda006', 0.6), black = paint('#262c36', 0.45), steel = { color: '#a8b2bf', metal: 1, gloss: 0.75 };

export function build() {
  const m = new Model();
  // It lies on its side with the lens to the left. Heights along the turned line run from the tail to the lens.
  m.move(at(0, 0.5, 0).multiply(turnY(16)).multiply(at(0, 0, 0, 90)), () => {
    m.part('body', () => { turned(m, smooth([[0.001, -1.55], [0.24, -1.55], [0.29, -1.5], [0.3, -1.3]], 12), { n: 60, mat: black, tag: 'tail' }); turned(m, [[0.29, -1.32], [0.3, -1.3], [0.3, 0.42]], { n: 60, mat: yellow, over: 'tail', tag: 'body' }); });
    m.part('grip', () => turned(m, [[0.3, -1.14], ...Array.from({ length: 25 }, (_, i) => [i % 2 ? 0.335 : 0.315, -1.12 + i * 0.034]), [0.3, -0.28]], { n: 56, mat: black, over: ['body', 'tail'], noShadow: true, tag: 'grip' }));
    m.part('head', () => { turned(m, smooth([[0.3, 0.4], [0.32, 0.5], [0.46, 0.86], [0.5, 0.98], [0.5, 1.2]], 24), { n: 64, mat: yellow, over: ['body', 'tail', 'grip'], tag: 'head' }); turned(m, [[0.5, 1.16], [0.535, 1.18], [0.535, 1.36], [0.5, 1.39], [0.45, 1.39]], { n: 64, mat: black, over: ['head', 'body'], tag: 'rim' }); });
    m.part('lens', () => { const disc = (r, mat, y, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], p: circle(r, 56).map(([x, z]) => m.point([x, y, z])), n: m.dir([0, 1, 0]) }], mat, over, tag }); disc(0.455, steel, 1.385, 'cup', ['rim', 'head']); disc(0.42, { color: '#ffe9a0', glow: 1, gloss: 0 }, 1.386, 'lit', ['cup', 'rim', 'head']); disc(0.24, { color: '#fff6d8', glow: 1, gloss: 0 }, 1.387, 'hot', ['lit', 'cup', 'rim', 'head']); disc(0.1, { color: '#ffffff', glow: 1, gloss: 0 }, 1.388, 'bulb', ['hot', 'lit', 'cup', 'rim', 'head']); });
    m.part('switch', () => { m.move(at(0.3, 0.1, 0.06), () => { m.box({ x: [-0.02, 0.035], y: [-0.2, 0.2], z: [-0.1, 0.1], r: 0.04, bevel: 0.012, mat: black, over: ['body', 'grip'], tag: 'plate' }); m.box({ x: [0.03, 0.085], y: [0, 0.14], z: [-0.06, 0.06], r: 0.03, bevel: 0.012, mat: paint('#c8161f', 0.5), over: ['plate', 'body'] }); }); });
  });
  return m;
}
