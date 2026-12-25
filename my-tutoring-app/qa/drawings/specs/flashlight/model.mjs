/** A yellow flashlight, switched on. Decimetres times two. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { flow } from '../../kit/workings.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.6, 2.6, 7.4], to: [0.05, 0.42, 0], fov: 23, size: 950 };
const yellow = paint('#dda006', 0.6), black = paint('#262c36', 0.45), steel = { color: '#a8b2bf', metal: 1, gloss: 0.75 };

/** `slide`: how far the switch is pushed towards the lens. */
export function build({ slide = 0 } = {}) {
  const m = new Model();
  // It lies on its side with the lens to the left. Heights along the turned line run from the tail to the lens.
  m.move(at(0, 0.5, 0).multiply(turnY(16)).multiply(at(0, 0, 0, 90)), () => {
    m.part('body', () => { turned(m, smooth([[0.001, -1.55], [0.24, -1.55], [0.29, -1.5], [0.3, -1.3]], 12), { n: 60, mat: black, tag: 'tail' }); turned(m, [[0.29, -1.32], [0.3, -1.3], [0.3, 0.42]], { n: 60, mat: yellow, over: 'tail', tag: 'body' }); });
    m.part('grip', () => turned(m, [[0.33, -1.14], [0.33, -0.28]], { n: 56, mat: black, over: ['body', 'tail'], noShadow: true, tag: 'grip' }));
    m.part('head', () => { turned(m, smooth([[0.3, 0.4], [0.32, 0.5], [0.46, 0.86], [0.5, 0.98], [0.5, 1.2]], 24), { n: 64, mat: yellow, over: ['body', 'tail', 'grip'], tag: 'head' }); turned(m, [[0.5, 1.16], [0.535, 1.18], [0.535, 1.36], [0.5, 1.39], [0.45, 1.39]], { n: 64, mat: black, over: ['head', 'body'], tag: 'rim' }); });
    m.part('lens', () => { const disc = (r, mat, y, tag, over) => m.keep({ faces: [{ kind: 'cap', holes: [], p: circle(r, 56).map(([x, z]) => m.point([x, y, z])), n: m.dir([0, 1, 0]) }], mat, over, tag }); disc(0.455, steel, 1.385, 'cup', ['rim', 'head']); disc(0.42, { color: '#ffe9a0', glow: 1, gloss: 0 }, 1.386, 'lit', ['cup', 'rim', 'head']); disc(0.24, { color: '#fff6d8', glow: 1, gloss: 0 }, 1.387, 'hot', ['lit', 'cup', 'rim', 'head']); disc(0.1, { color: '#ffffff', glow: 1, gloss: 0 }, 1.388, 'bulb', ['hot', 'lit', 'cup', 'rim', 'head']); });
    m.part('switch', () => { m.move(at(0.3, 0.1, 0.06), () => { m.box({ x: [-0.02, 0.035], y: [-0.2, 0.2], z: [-0.1, 0.1], r: 0.04, bevel: 0.012, mat: black, over: ['body', 'grip'], tag: 'plate' }); m.box({ x: [0.03, 0.085], y: [slide, slide + 0.14], z: [-0.06, 0.06], r: 0.03, bevel: 0.012, mat: paint('#c8161f', 0.5), over: ['plate', 'body'] }); }); });
  });
  return m;
}

/** Where a place on the lying flashlight is: `y` along it from the tail to the lens, `x` up from its middle line. */
const on = (x, y, z = 0) => { const a = (16 * Math.PI) / 180; return [-y * Math.cos(a) + z * Math.sin(a), 0.5 + x, y * Math.sin(a) + z * Math.cos(a)]; };

/** Two batteries on a spring, the bulb they touch, and the metal strip that goes back past the switch to the tail. */
function inside(m) {
  const metal = { color: '#b9c3cf', metal: 1, gloss: 0.6 }, round = (r, a, b, mat, more) => turned(m, smooth([[0.001, a], [r * 0.94, a], [r, a + 0.02], [r, b - 0.02], [r * 0.94, b], [0.001, b]], 16), { n: 48, mat, ...more });
  m.move(at(0, 0.5, 0).multiply(turnY(16)).multiply(at(0, 0, 0, 90)), () => {
    m.part('spring', () => tube(m, Array.from({ length: 90 }, (_, i) => { const u = i / 89, a = u * 5 * 2 * Math.PI, r = 0.2 - 0.09 * u; return [r * Math.cos(a), -1.53 + 0.2 * u, r * Math.sin(a)]; }), 0.016, metal, { n: 8 }));
    m.part('batteries', () => { for (const y of [-1.33, -0.52]) { round(0.225, y, y + 0.52, paint('#5b6676', 0.6)); round(0.225, y + 0.52, y + 0.72, paint('#f4f7fb', 0.6)); round(0.07, y + 0.72, y + 0.81, metal); } });
    m.part('strip', () => {
      m.box({ x: [0.255, 0.275], y: [-1.52, -0.04], z: [-0.05, 0.05], bevel: 0.006, mat: metal });
      m.box({ x: [0, 0.275], y: [-1.55, -1.53], z: [-0.05, 0.05], bevel: 0.006, mat: metal });
      m.box({ x: [0.255, 0.275], y: [0.12, 0.5], z: [-0.05, 0.05], bevel: 0.006, mat: metal });
      m.box({ x: [0.09, 0.275], y: [0.48, 0.5], z: [-0.05, 0.05], bevel: 0.006, mat: metal });
    });
    m.part('bulb', () => {
      round(0.075, 0.29, 0.42, metal); round(0.1, 0.42, 0.62, metal);
      turned(m, smooth([[0.08, 0.62], [0.1, 0.68], [0.17, 0.82], [0.16, 0.94], [0.09, 1.02], [0.001, 1.04]], 20), { n: 44, mat: { color: '#fff6d8', glow: 1, gloss: 0 } });
    });
    // The shiny cup round the bulb stays faint, so the bulb shows.
    m.part('cup', () => turned(m, smooth([[0.11, 0.62], [0.24, 0.76], [0.36, 1.0], [0.43, 1.34]], 16), { n: 56, mat: metal }));
  });
}

/** The switch goes on, electricity runs all the way round, and the bulb shines. Then the switch goes off again. */
function lit(t) {
  const shine = { color: '#fff6d8', glow: 1, gloss: 0 }, on = [0.12, 0.8], slide = through(t, [[0.06, -0.1], [0.12, 0.05], [0.8, 0.05], [0.86, -0.1]]), m = build({ slide });
  inside(m);
  m.move(at(0, 0.5, 0).multiply(turnY(16)).multiply(at(0, 0, 0, 90)), () => {
    flow(m, 'strip', [[0.02, -1.54, 0.06], [0.29, -1.54, 0.06], [0.29, 0.5, 0.06], [0.1, 0.5, 0.1], [0.03, 0.85, 0.17], [0, 0.3, 0.12], [0, 0.2, 0.24], [0, -1.33, 0.24], [0, -1.5, 0.2]], { t, during: on, full: true, takes: 0.4, gap: 0.3, r: 0.032, over: [] });
    const light = { bead: true, when: on, noShadow: true };
    m.part('bulb', () => {
      m.ball({ at: [0, 0.86, 0.02], r: 0.17, mat: shine, ...light });
      for (const a of [-24, -12, 0, 12, 24]) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); m.rod([0.85 * s, 0.6 + 1.05 * c, 0], [1.45 * s, 0.6 + 1.7 * c, 0], 0.016, shine, { n: 10, ...light }); }
    });
  });
  return m;
}

export const views = {
  topics: ['flashlight'],
  whole: { says: 'A flashlight makes light you can carry in your hand.' },
  parts: {
    says: 'Hold the grip. Push the switch. Light comes out through the lens.',
    build,
    shows: [
      { name: 'Lens', hue: 'amber', of: ['lens'], at: on(0, 1.4), tells: 'It lets the light shine out.' },
      { name: 'Head', hue: 'blue', of: ['head'], at: on(0.1, 0.8, 0.42), put: [22, -3], tells: 'It holds the light at the front.' },
      { name: 'Tube', hue: 'purple', of: [(s) => s.tag === 'body'], at: on(-0.05, 0.1, 0.3), tells: 'It keeps the batteries inside.' },
      { name: 'Switch', hue: 'pink', of: ['switch'], at: on(0.38, 0.17), tells: 'It turns the light on.' },
      { name: 'Grip', hue: 'cyan', of: ['grip'], at: on(-0.05, -0.7, 0.33), tells: 'It helps your hand hold on.' },
      { name: 'End cap', hue: 'orange', of: [(s) => s.tag === 'tail'], at: on(0.1, -1.4, 0.27), tells: 'It keeps the batteries in.' },
    ],
  },
  inside: {
    says: 'The batteries push electricity round a loop. The switch joins the loop, and the bulb shines.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 6, frames: 60, travels: true, build: lit },
    shows: [
      { name: 'Batteries', hue: 'blue', of: ['batteries'], at: on(0, -0.2, 0.22), put: [62, 88], tells: 'They give the light its power.' },
      { name: 'Bulb', hue: 'amber', of: ['bulb'], at: on(0, 0.88, 0.16), tells: 'It glows and makes the light.' },
      { name: 'Switch', hue: 'pink', of: ['switch'], at: on(0.38, 0.17), tells: 'It turns the light on.' },
      { name: 'Metal strip', hue: 'cyan', of: ['strip'], at: on(0.27, -0.9), tells: 'It takes the power to the bulb.' },
      { name: 'Spring', hue: 'purple', of: ['spring'], at: on(0, -1.45, 0.16), tells: 'It holds the batteries tight.' },
    ],
  },
};
