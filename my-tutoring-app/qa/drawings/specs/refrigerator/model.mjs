/** A refrigerator, 75 cm wide and 175 cm tall, the freezer on top. Centimetres; it stands on y = 0 and faces the child. */
import { Model, at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { hoses, pump, without } from '../../kit/workings.mjs';

export const view = { from: [-190, 205, 400], to: [0, 87, 0], fov: 28, size: 1000 };
const steel = { color: '#b9c3cf', metal: 1, gloss: 0.62 }, side = paint('#8a95a5', 0.45), dark = paint('#262e3b', 0.5), F = 32;
export function build() {
  const m = new Model();
  m.part('feet', () => { m.box({ x: [-35, 35], y: [0, 7], z: [-28, 28], mat: dark }); });
  m.part('body', () => { m.box({ x: [-37.5, 37.5], y: [7, 175], z: [-F, F - 6], bevel: 0.8, mat: side }); });
  m.part('freezer-door', () => m.box({ x: [-37.5, 37.5], y: [122.6, 175], z: [F - 5.4, F + 1], bevel: 1.2, r: 1.5, mat: steel }));
  m.part('door', () => m.box({ x: [-37.5, 37.5], y: [8, 121.4], z: [F - 5.4, F + 1], bevel: 1.2, r: 1.5, mat: steel }));
  m.part('handles', () => { for (const [a, b] of [[128, 154], [74, 116]]) { for (const y of [a + 3, b - 3]) m.rod([31, y, F + 1], [31, y, F + 5], 1, M.steel, { n: 14 }); m.rod([31, a, F + 6], [31, b, F + 6], 1.5, M.chrome, { n: 24, bevel: 0.4 }); } });
  m.part('note', () => { m.box({ x: [-24, -8], y: [92, 112], z: [F + 1, F + 1.2], mat: paint('#fdf6df', 0.2) }); m.ext({ pts: circle(4.6, 24, -16, 103), from: F + 1.2, to: F + 1.3, mat: paint('#f4b531', 0.3) }); m.box({ x: [-22, -10], y: [94, 96.4], z: [F + 1.2, F + 1.3], mat: paint('#46a86a', 0.3) }); m.rod([-16, 111, F + 1.2], [-16, 111, F + 2.2], 1.6, paint('#d8433b', 0.6), { n: 24, bevel: 0.3 }); });
  return m;
}

// ── Views ────────────────────────────────────────────────────────────────────
/** A pump pushes a cold liquid through thin pipes behind the food. The pipes take the heat out of the box. */
function inside(m) {
  m.part('cold-pipes', () => { const y = (i) => 40 + i * 11, pts = []; for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1; pts.push([s * 30, y(i), -22], [-s * 30, y(i), -22]); } for (let i = 1; i < pts.length; i++) { m.rod(pts[i - 1], pts[i], 1.3, M.steel, { n: 12 }); m.ball({ at: pts[i], r: 1.3, mat: M.steel }); } });
  m.part('shelves', () => { for (const y of [36, 64, 92, 122]) m.box({ x: [-33, 33], y: [y, y + 1.6], z: [-17, 20], bevel: 0.3, mat: M.steel }); });
  const jar = (x, y, z, line) => m.move(at(x, y, z), () => m.lathe({ line, mat: M.white, n: 28 }));
  m.part('food', () => {
    jar(-21, 65.8, 4, [[4.6, 0], [4.6, 13], [2.2, 18], [2.2, 21], [2.6, 21], [2.6, 23]]);
    for (const x of [-3, 6, 15]) m.ball({ at: [x, 70.3, 6], r: 4.4, mat: M.white });
    m.box({ x: [-26, -2], y: [37.8, 48], z: [-6, 12], bevel: 0.8, r: 1, mat: M.white }); m.move(at(17, 37.8, 4), () => m.lathe({ line: [[6, 0], [11, 5], [12, 9], [9, 14], [0, 16]], mat: M.white, n: 32 }));
    jar(18, 93.8, 4, [[6, 0], [6, 11], [6.4, 11], [6.4, 13]]); m.ext({ pts: [[-28, 93.8], [-6, 93.8], [-28, 104]], from: 0, to: 12, bevel: 0.5, mat: M.white });
  });
  m.part('ice', () => { for (const [x, y] of [[-24, 123.8], [-14, 123.8], [-4, 123.8], [-19, 133], [-9, 133]]) m.box({ x: [x, x + 8.6], y: [y, y + 8.6], z: [0, 8.6], bevel: 0.8, mat: M.white }); });
  pump(m, { x: [-20, 14], y: 21, z: 6, r: 10 });
  hoses(m, 'pump', [[[13, 21, 6], [25, 21, 0], [30, 30, -16], [30, 40, -22]]], 1.4);
}
export const views = {
  whole: { says: 'A refrigerator is a cold box that keeps food fresh.' },
  parts: {
    says: 'The top door is for frozen food. The big door is for food that just needs to be cool.',
    shows: [
      { name: 'Freezer door', hue: 'cyan', of: ['freezer-door'], at: [-14, 150, F + 1], tells: 'It keeps ice and ice cream frozen.' },
      { name: 'Handles', hue: 'amber', of: ['handles'], at: [31, 96, F + 7.4], tells: 'They help you pull the doors open.' },
      { name: 'Big door', hue: 'blue', of: ['door'], at: [-8, 52, F + 1], tells: 'It keeps the cold air in.' },
      { name: 'Picture', hue: 'pink', of: ['note'], at: [-22, 99, F + 1.3], tells: 'It is held on by a magnet.' },
    ],
  },
  inside: {
    says: 'A pump pushes a cold liquid through pipes. The pipes take the heat away from the food.',
    build: () => { const m = without(build(), 'note'); inside(m); return m; },
    shows: [
      { name: 'Ice', hue: 'blue', of: ['ice'], at: [0, 128, 8.6], put: [-6, 22], tells: 'It is water frozen hard.' },
      { name: 'Cold pipes', hue: 'cyan', of: ['cold-pipes'], at: [-28, 150, -21], put: [2, 4], tells: 'They take the heat away.' },
      { name: 'Food', hue: 'orange', of: ['food'], at: [-21, 74, 8.6], tells: 'It stays cold and fresh.' },
      { name: 'Shelves', hue: 'purple', of: ['shelves'], at: [31, 64.8, 20], tells: 'They hold up the food.' },
      { name: 'Pump', hue: 'amber', of: ['pump'], at: [-4, 21, 16], tells: 'It pushes the cold liquid round.' },
    ],
  },
};
