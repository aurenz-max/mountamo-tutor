/** A two-slice toaster, 30 cm long, its lever at the left end. Centimetres; it stands on y = 0. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { ease } from '../../kit/parts.mjs';
import { hoses, without } from '../../kit/workings.mjs';

export const view = { from: [-44, 38, 58], to: [0, 11.5, 0], fov: 30, size: 900 };
const red = paint('#c9302c', 0.85), dark = paint('#262d3a', 0.5), crust = paint('#a8652a', 0.2), crumb = paint('#e3b063', 0.12);
const SLOTS = [-3.6, 3.6];
const bread = (x0, x1, y0, y1) => round([[x0, y0], [x1, y0], [x1, y1 - 3], [x1 + 0.7, y1 - 1.6], [x1 - 1.2, y1], [x0 + 1.2, y1], [x0 - 0.7, y1 - 1.6], [x0, y1 - 3]], [0.6, 0.6, 0.6, 1, 1.4, 1.4, 1, 0.6]);

export function build() {
  const m = new Model();
  m.part('feet', () => { for (const x of [-11, 11]) for (const z of [-5.5, 5.5]) m.rod([x, 0, z], [x, 1.2, z], 1.3, dark, { n: 18 }); });
  m.part('body', () => m.ext({ pts: round(rect(-8.2, 1.2, 8.2, 18.5), [0.8, 0.8, 4, 4]), axis: 'x', from: -13, to: 13, bevel: 0.4, mat: red, tag: 'body' }));
  m.part('ends', () => { for (const s of [-1, 1]) m.ext({ pts: round(rect(-8.4, 1.2, 8.4, 18.7), [0.8, 0.8, 4, 4]), axis: 'x', from: s < 0 ? -14.8 : 13, to: s < 0 ? -13 : 14.8, bevel: 0.6, mat: dark }); });
  m.part('slots', () => { for (const z of SLOTS) m.box({ x: [-10.5, 10.5], y: [18.5, 18.8], z: [z - 1.7, z + 1.7], bevel: 0.12, mat: M.steel, over: 'body', tag: 'slot' }); for (const z of SLOTS) m.box({ x: [-10, 10], y: [18.8, 18.84], z: [z - 1.2, z + 1.2], mat: M.black, over: 'slot' }); });
  m.part('toast', () => { for (const z of SLOTS) { m.ext({ pts: bread(-7, 7, 18.86, 26), from: z - 0.75, to: z + 0.75, bevel: 0.2, mat: crust }); m.ext({ pts: bread(-6.3, 6.3, 18.9, 25.3), from: z + 0.75, to: z + 0.8, mat: crumb }); } });
  m.part('lever', () => { m.box({ x: [-14.95, -14.8], y: [4.5, 15.5], z: [-0.6, 0.6], mat: M.black }); m.box({ x: [-17.4, -14.95], y: [13, 14.8], z: [-2.4, 2.4], bevel: 0.4, r: 0.6, mat: M.steel }); });
  m.part('dial', () => { m.rod([-14.8, 7, 5], [-16.2, 7, 5], 1.8, M.steel, { n: 28, bevel: 0.3 }); m.box({ x: [-16.35, -16.2], y: [7, 8.6], z: [4.8, 5.2], mat: M.black }); });
  m.part('cord', () => m.hose({ pts: [[14.8, 3, -3], [17.5, 1.4, -3], [20, 0.5, -1], [23, 0.5, 2], [22, 0.5, 6]], r: 0.45, mat: M.hose }));
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** One round, from bread in the hot wires: it pops up, new bread goes down, and the wires glow again. */
const POP = 0.5, UP = 0.56, NEW = 0.8, DOWN = 0.9, HOT = 0.94;
const lift = (t) => 9.5 * (t < POP ? 0 : t < UP ? ease((t - POP) / (UP - POP)) : t < NEW ? 1 : 1 - ease((t - NEW) / (DOWN - NEW)));
/** The bread gets darker as it toasts: how dark, and when. */
const TOASTED = [['#f8fafc', [NEW, 0.12]], ['#b9bfc9', [0.12, 0.32]], ['#858d9c', [0.32, NEW]]];

/** The toast is drawn down in the slots, between the hot wires, held there by the lever. `t`: a moment of the round, or none for the still. */
function inside(m, t) {
  const films = t !== undefined, y = films ? lift(t) : 0;
  const wires = (z, part = 'wires', when) => { m.part(part, () => { for (let i = 0; i < 7; i++) m.rod([-9, 5.2 + i * 1.9, z], [9, 5.2 + i * 1.9, z], 0.28, part === 'wires' ? M.lamp : M.worn, { n: 10, when }); if (part === 'wires') for (const x of [-9.3, 9.3]) m.box({ x: [x - 0.3, x + 0.3], y: [4.4, 17.4], z: [z - 0.3, z + 0.3], bevel: 0.05, mat: M.steel }); }); };
  for (const z of [-6.2, 0, 6.2]) if (films) { wires(z, 'wires', [HOT, POP + 0.04]); wires(z, 'cool wires', [POP + 0.04, HOT]); } else wires(z);
  const slice = (more) => m.part('toast', () => { for (const z of SLOTS) m.ext({ pts: bread(-7, 7, 4.8 + y, 17.2 + y), from: z - 0.75, to: z + 0.75, bevel: 0.2, mat: M.white, ...more }); });
  if (films) for (const [color, when] of TOASTED) slice({ mat: { ...M.white, color }, when }); else slice();
  m.part('tray', () => { for (const z of SLOTS) m.box({ x: [-11.4, 9], y: [4.0 + y, 4.6 + y], z: [z - 0.9, z + 0.9], bevel: 0.1, mat: M.steel }); m.box({ x: [-12.4, -11.4], y: [4.0 + y, 4.9 + y], z: [-4.5, 4.5], bevel: 0.1, mat: M.steel }); });
  // The lever is pushed down in this view, so its handle stands low.
  m.part('lever-down', () => { m.box({ x: [-14.6, -12.4], y: [4.2 + y, 4.8 + y], z: [-0.6, 0.6], mat: M.steel }); m.box({ x: [-17.4, -14.95], y: [4.4 + y, 6.2 + y], z: [-2.4, 2.4], bevel: 0.4, r: 0.6, mat: M.steel }); });
  hoses(m, 'spring', [Array.from({ length: 57 }, (_, i) => [-11.9 + 0.95 * Math.cos(i * Math.PI / 4), 5.2 + y + i * 0.2 * (1 - y / 12), 3.6 + 0.95 * Math.sin(i * Math.PI / 4)])], 0.2);
}
export const views = {
  whole: { says: 'A toaster turns soft bread into hot, crunchy toast.' },
  parts: {
    says: 'Bread goes in the slots. Push the lever down, and the toast pops up when it is ready.',
    shows: [
      { name: 'Toast', hue: 'amber', of: ['toast'], at: [1, 23, 4.4], tells: 'It is bread made hot and crunchy.' },
      { name: 'Slots', hue: 'cyan', of: ['slots'], at: [9.8, 18.8, 4.6], tells: 'They are where the bread goes in.' },
      { name: 'Lever', hue: 'pink', of: ['lever'], at: [-17.4, 14, 1], tells: 'It pushes the bread down.' },
      { name: 'Dial', hue: 'purple', of: ['dial'], at: [-16.2, 7, 5], tells: 'It sets how brown the toast gets.' },
      { name: 'Cord', hue: 'orange', of: ['cord'], at: [22.9, 0.9, 2.4], tells: 'It brings in the electricity.' },
      { name: 'Body', hue: 'blue', of: ['body', 'ends'], at: [4, 9, 8.2], tells: 'It keeps your fingers safe from the heat.' },
    ],
  },
  inside: {
    says: 'Electricity makes thin wires glow hot, and they toast the bread. Then a spring pops it up.',
    build: () => { const m = without(build(), 'toast', 'lever', 'slots'); inside(m); return m; },
    motion: { seconds: 7, frames: 50, travels: true, build: (t) => { const m = without(build(), 'toast', 'lever', 'slots'); inside(m, t); return m; } },
    // Cool wires are no part of their own, so they stay grey.
    plain: (s) => s.part === 'cool wires',
    shows: [
      { name: 'Hot wires', hue: 'orange', of: ['wires'], at: [5, 12.8, 6.4], tells: 'They glow and toast the bread.' },
      { name: 'Bread', hue: 'amber', of: ['toast'], at: [-2, 16.6, 4.3], tells: 'It sits between the hot wires.' },
      { name: 'Spring', hue: 'purple', of: ['spring'], at: [-11.9, 13, 4.5], tells: 'It pops the toast up.' },
      { name: 'Lever', hue: 'pink', of: ['lever-down'], at: [-17.4, 5.3, 1], tells: 'It pushes the bread down.' },
      { name: 'Bread tray', hue: 'cyan', of: ['tray'], at: [0, 4.3, 4.5], tells: 'It holds the bread up.' },
    ],
  },
};
