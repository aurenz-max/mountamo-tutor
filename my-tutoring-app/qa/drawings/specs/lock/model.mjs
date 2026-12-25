/** A brass padlock. Centimetres divided by two. */
import { at, circle, Model, rad, rect, round, turnX } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-1.9, 2.2, 8.6], to: [0, 1.1, 0], fov: 21, size: 800 };
const brass = paint('#cf9a20', 0.85), dark = paint('#9a6c0c', 0.7), steel = paint('#a5b0bd', 0.9), black = paint('#1c1a18', 0.1);

/** `up`: how far the shackle has popped out. */
export function build({ up = 0 } = {}) {
  const m = new Model(), W = 0.95, D = 0.36, H = 1.35;
  m.part('shackle', () => m.move(at(0, up), () => tube(m, smooth([[-0.56, 1.0, 0], [-0.56, 1.75, 0], [-0.42, 2.1, 0], [0, 2.27, 0], [0.42, 2.1, 0], [0.56, 1.75, 0], [0.56, 1.0, 0]], 50), 0.135, steel, { n: 26, tag: 'shackle' })));
  m.part('body', () => { m.ext({ pts: round(rect(-W, 0, W, H), 0.2), from: -D, to: D, bevel: 0.08, mat: brass, over: 'shackle', tag: 'body' }); for (const s of [-1, 1]) m.move(at(s * 0.56, H, 0), () => m.lathe({ line: [[0.2, -0.01], [0.2, 0.05], [0.14, 0.07]], n: 32, mat: dark, over: ['body'], tag: 'collar' })); });
  m.part('shackle', () => { for (const s of [-1, 1]) m.rod([s * 0.56, H + 0.04, 0], [s * 0.56, 1.72 + up, 0], 0.135, steel, { over: ['body', 'collar', 'shackle'], n: 32 }); });
  m.part('plate', () => { m.move(at(0, 0.66, D).multiply(turnX(90)), () => m.lathe({ line: [[0.42, 0], [0.42, 0.03], [0.38, 0.05]], n: 48, mat: dark, over: ['body'], tag: 'plate' })); const hole = [...Array.from({ length: 21 }, (_, i) => { const a = rad(-60 + i * 15); return [0.11 * Math.cos(a), 0.75 + 0.11 * Math.sin(a)]; }), [-0.09, 0.42], [0.09, 0.42]]; m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: hole.map(([x, y]) => [x, y, D + 0.055]) }], mat: black, over: ['plate', 'body'], noShadow: true }); });
  return m;
}

/** A spring pushes a latch into a notch in the shackle. The key turns the barrel, and its arm pulls the latch back out. */
function inside(m, { up = 0, back = 0, turn = 0 } = {}) {
  const steel = paint('#c3ccd8', 0.8), rod = (a, b, r, tag) => m.rod(a, b, r, steel, { n: 28, tag });
  m.part('shackle', () => m.move(at(0, up), () => { rod([-0.56, 1.02, 0], [-0.56, 0.3, 0], 0.135); rod([0.56, 1.02, 0], [0.56, 0.99, 0], 0.135); rod([0.56, 0.99, 0], [0.56, 0.85, 0], 0.06, 'notch'); rod([0.56, 0.85, 0], [0.56, 0.6, 0], 0.135); }));
  m.part('latch', () => m.move(at(-back, 0), () => { m.box({ x: [-0.16, 0.5], y: [0.87, 0.97], z: [-0.07, 0.07], bevel: 0.015, mat: steel, over: 'notch', tag: 'latch' }); m.rod([-0.1, 0.92, 0.07], [-0.1, 0.92, 0.2], 0.04, steel, { n: 16, over: 'latch', tag: 'peg' }); }));
  m.part('spring', () => { coil(m, [-0.4, 0.92, 0], [-0.17 - back, 0.92, 0], 0.06, 4, 0.016, steel); m.box({ x: [-0.43, -0.4], y: [0.82, 1.02], z: [-0.08, 0.08], bevel: 0.008, mat: steel }); });
  m.part('barrel', () => m.move(at(0, 0.6, 0, turn).multiply(at(0, -0.6)), () => { m.rod([0, 0.6, -0.2], [0, 0.6, 0.34], 0.2, steel, { n: 40, bevel: 0.02, tag: 'barrel' }); m.box({ x: [-0.045, 0.045], y: [0.74, 1.0], z: [0.1, 0.18], bevel: 0.012, mat: steel, over: ['latch', 'peg', 'barrel'] }); m.ext({ pts: circle(0.075, 20, 0, 0.66), from: 0.34, to: 0.345, mat: paint('#1c1a18'), over: 'barrel' }); }));
}
/** A key goes in, turns the barrel, and comes out again after the shackle is pushed back down. It has no name of its own, so it stays pale and hides nothing. */
function unlock(t) {
  const turn = through(t, [[0.2, 0], [0.34, 28], [0.62, 28], [0.72, 0]]), back = through(t, [[0.2, 0], [0.34, 0.15], [0.62, 0.15], [0.72, 0]]), up = through(t, [[0.33, 0], [0.4, 0.34], [0.5, 0.34], [0.62, 0]]);
  const out = through(t, [[0.04, 1.5], [0.18, 0], [0.76, 0], [0.92, 1.5]]), key = paint('#d9a441', 0.8), m = build({ up });
  inside(m, { up, back, turn });
  m.part('key', () => m.move(at(0, 0.6, 0.4 + out, turn), () => { const o = { when: [0.04, 0.92], noShadow: true }; m.box({ x: [-0.045, 0.045], y: [-0.14, 0.1], z: [-0.3, 0.42], bevel: 0.012, mat: key, ...o }); m.ext({ pts: circle(0.34, 40, 0, -0.1), holes: [circle(0.13, 24, 0, -0.26)], from: 0.42, to: 0.5, bevel: 0.02, mat: key, ...o }); }));
  return m;
}

export const views = {
  topics: ['padlock', 'a lock', 'the lock', 'locks', 'lock and key'],
  whole: { says: 'A lock keeps things shut until you have the right key.' },
  parts: {
    says: 'Push the shackle in to lock it. Put the key in the keyhole to open it.',
    shows: [
      { name: 'Shackle', hue: 'blue', of: ['shackle'], tells: 'It is the bar that holds on.', at: [-0.55, 1.51, -0.11] },
      { name: 'Keyhole', hue: 'pink', of: ['plate'], tells: 'It is where the key goes.', at: [-0.01, 0.67, 0.4] },
      { name: 'Case', hue: 'amber', of: ['body'], tells: 'It keeps the moving parts safe.', at: [-0.59, 0.98, -0.11] },
    ],
  },
  inside: {
    says: 'A spring pushes the latch into the shackle. The key turns the barrel, the latch slides back, and the shackle pops up.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 7, frames: 56, travels: true, build: unlock },
    shows: [
      { name: 'Shackle', hue: 'blue', of: ['shackle'], tells: 'It has a notch for the latch.', at: [-0.54, 1.5, -0.2] },
      { name: 'Latch', hue: 'orange', of: ['latch'], tells: 'It holds the shackle shut.', at: [0.22, 0.93, 0.11], put: [92, 40] },
      { name: 'Spring', hue: 'purple', of: ['spring'], tells: 'It pushes the latch.', at: [-0.38, 0.95, -0.01] },
      { name: 'Barrel', hue: 'cyan', of: ['barrel'], tells: 'It turns when the right key turns.', at: [0.01, 0.59, 0.2] },
    ],
  },
};
