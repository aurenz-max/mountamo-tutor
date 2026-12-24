/** A red brick school with a clock tower and a flag. Metres divided by four. */
import { at, circle, cross, Model, rect, sub, unit } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { mesh, smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-5.5, 4.6, 14], to: [0, 1.35, 0], fov: 23, size: 1000 };
const brick = paint('#a0442c', 0.06), mortar = paint('#d2b9a4'), trim = paint('#dfe3e8', 0.25), slate = paint('#4a5568', 0.2), glass = { color: '#3f8fc4', gloss: 1 }, door = paint('#1c5fa8', 0.45);

export function build() {
  const m = new Model(), W = 2.3, D = 0.8, H = 1.5, F = D + 0.28;
  const lines = (x0, x1, y0, y1, z) => { for (let y = y0 + 0.14; y < y1 - 0.03; y += 0.14) m.paint({ p: [[x0, y, z], [x1, y, z]], n: [0, 0, 1], mat: mortar, width: 0.01, opacity: 0.55 }); };
  const pane = (x, y, w, h, z, over) => { m.box({ x: [x - w - 0.05, x + w + 0.05], y: [y - h - 0.05, y + h + 0.05], z: [z, z + 0.04], bevel: 0.012, mat: trim, over, tag: 'pane' }); for (const a of [-1, 1]) for (const b of [-1, 1]) m.paint({ p: rect(x + (a < 0 ? -w : 0.015), y + (b < 0 ? -h : 0.015), x + (a < 0 ? -0.015 : w), y + (b < 0 ? -0.015 : h)).map(q => [...q, z + 0.04]), n: [0, 0, 1], mat: glass }); };
  m.part('ground', () => m.box({ x: [-W - 0.12, W + 0.12], y: [0, 0.08], z: [-D - 0.1, D + 0.12], bevel: 0.02, mat: paint('#8b929c', 0.1), tag: 'base' }));
  m.part('walls', () => { m.box({ x: [-W, W], y: [0.08, H], z: [-D, D], mat: brick, over: 'base', tag: 'wall' }); lines(-W, W, 0.08, H, D); for (let y = 0.22; y < H; y += 0.14) m.paint({ p: [[-W, y, -D], [-W, y, D]], n: [-1, 0, 0], mat: mortar, width: 0.01, opacity: 0.55 }); });
  m.part('windows', () => { for (const x of [-1.85, -1.12, 1.12, 1.85]) for (const y of [0.52, 1.12]) pane(x, y, 0.2, 0.19, D, 'wall'); for (const z of [-0.4, 0.4]) for (const y of [0.52, 1.12]) { m.box({ x: [-W - 0.04, -W], y: [y - 0.24, y + 0.24], z: [z - 0.24, z + 0.24], bevel: 0.012, mat: trim, over: 'wall', tag: 'pane' }); m.paint({ p: rect(z - 0.18, y - 0.18, z + 0.18, y + 0.18).map(([q, h]) => [-W - 0.04, h, q]), n: [-1, 0, 0], mat: glass }); } });
  m.part('roof', () => { m.box({ x: [-W - 0.1, W + 0.1], y: [H, H + 0.09], z: [-D - 0.1, D + 0.1], bevel: 0.02, mat: trim, over: ['wall', 'pane'], tag: 'eave' }); const h = H + 0.09, t = h + 0.62, a = W + 0.06, b = D + 0.06, r = a - 0.7; m.keep({ faces: [{ p: [[-a, h, b], [a, h, b], [r, t, 0], [-r, t, 0]] }, { p: [[-a, h, -b], [-a, h, b], [-r, t, 0]] }, { p: [[a, h, b], [a, h, -b], [r, t, 0]] }, { p: [[a, h, -b], [-a, h, -b], [-r, t, 0], [r, t, 0]] }].map(({ p }) => ({ kind: 'cap', holes: [], p, n: unit(cross(sub(p[1], p[0]), sub(p[2], p[0]))) })), mat: slate, over: ['eave', 'wall'], tag: 'roof' }); for (let i = 1; i < 8; i++) { const u = i / 8, q = (e, v) => e + (v - e) * u; m.paint({ p: [[q(-a, -r), q(h, t), q(b, 0)], [q(a, r), q(h, t), q(b, 0)]], n: unit([0, b, t - h]), mat: paint('#252d3b'), width: 0.012, opacity: 0.7 }); } });
  // The tower stands in front, with the door below and the clock above.
  const over = ['wall', 'eave', 'roof', 'base', 'pane'], T = 0.62, top = 2.55;
  m.part('tower', () => { m.box({ x: [-T, T], y: [0, top], z: [D - 0.6, F], mat: brick, over, tag: 'tower' }); lines(-T, T, 0, top, F); for (let y = 0.14; y < top; y += 0.14) m.paint({ p: [[-T, y, D - 0.6], [-T, y, F]], n: [-1, 0, 0], mat: mortar, width: 0.01, opacity: 0.55 });
    m.box({ x: [-T - 0.08, T + 0.08], y: [top, top + 0.1], z: [D - 0.68, F + 0.08], bevel: 0.02, mat: trim, over: [...over, 'tower'], tag: 'cap' });
    const y = top + 0.1, c = [0, y + 0.62, D - 0.6 + (F - D + 0.6) / 2], q = [[-T - 0.04, y, F + 0.04], [T + 0.04, y, F + 0.04], [T + 0.04, y, D - 0.64], [-T - 0.04, y, D - 0.64]]; m.keep({ faces: q.map((p, i) => { const r = q[(i + 1) % 4], f = [p, r, c]; return { kind: 'cap', holes: [], p: f, n: unit(cross(sub(f[1], f[0]), sub(f[2], f[0]))) }; }), mat: slate, over: [...over, 'cap', 'tower'], tag: 'spire' });
    m.rod([0, y + 0.55, c[2]], [0, y + 1.35, c[2]], 0.022, M.steel, { over: ['spire', 'roof'], tag: 'pole' });
    mesh(m, Array.from({ length: 13 }, (_, i) => { const u = i / 12; return [0, 0.5, 1].map(v => [0.02 + 0.62 * u, y + 0.93 + 0.36 * v + 0.03 * Math.sin(u * 6), c[2] + 0.07 * Math.sin(u * 7)]); }), { mat: { color: '#c01528', gloss: 0.15 }, ring: false, over: ['pole', 'spire', 'roof'] }); });
  m.part('clock', () => { m.ext({ pts: circle(0.3, 44, 0, 2.08), from: F, to: F + 0.05, bevel: 0.015, mat: trim, over: 'tower' }); const on = (p, mat, width) => m.paint({ p: p.map(([a, b]) => [a, 2.08 + b, F + 0.05]), n: [0, 0, 1], mat, width }); on(circle(0.25, 40), paint('#f4f6f8', 0.3)); for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI; on([[0.2 * Math.sin(a), 0.2 * Math.cos(a)], [0.235 * Math.sin(a), 0.235 * Math.cos(a)]], M.black, 0.018); } on([[0, 0], [-0.1, 0.08]], M.black, 0.03); on([[0, 0], [0, 0.18]], M.black, 0.022); });
  m.part('door', () => { m.ext({ pts: [[-0.4, 0.06], [0.4, 0.06], [0.4, 0.85], ...Array.from({ length: 13 }, (_, i) => [0.4 * Math.cos((i / 12) * Math.PI), 0.85 + 0.3 * Math.sin((i / 12) * Math.PI)]).slice(1, -1), [-0.4, 0.85]], from: F, to: F + 0.05, bevel: 0.015, mat: trim, over: 'tower', tag: 'jamb' }); const on = (p, mat, width) => m.paint({ p: p.map(q => [...q, F + 0.05]), n: [0, 0, 1], mat, width }); for (const s of [-1, 1]) { on(rect(s < 0 ? -0.32 : 0.012, 0.08, s < 0 ? -0.012 : 0.32, 0.82), door); on(rect(s < 0 ? -0.26 : 0.075, 0.45, s < 0 ? -0.075 : 0.26, 0.74), glass); on(circle(0.022, 12, s * 0.05, 0.38), { color: '#e0b040', metal: 1, gloss: 0.8 }); } on([[0.32, 0.88], ...Array.from({ length: 9 }, (_, i) => [0.32 * Math.cos((i / 8) * Math.PI), 0.88 + 0.2 * Math.sin((i / 8) * Math.PI)]), [-0.32, 0.88]], glass);
    m.box({ x: [-0.62, 0.62], y: [0, 0.07], z: [F + 0.05, F + 0.45], bevel: 0.015, mat: paint('#9aa1ab', 0.1), over: ['tower', 'jamb', 'base'] }); });
  return m;
}

/** Two floors of classrooms, each with desks and a board, a stair behind the front door, and a bell in the tower. */
function rooms(m) {
  const pale = paint('#c3ccd8', 0.3), z = 0.45;
  m.part('floors', () => { for (const y of [0.1, 0.8]) for (const s of [-1, 1]) m.box({ x: s < 0 ? [-2.24, -0.6] : [0.6, 2.24], y: [y, y + 0.04], z: [-0.7, z + 0.2], bevel: 0.01, mat: pale, tag: 'floor' }); });
  for (const y of [0.14, 0.84]) for (const s of [-1, 1]) {
    m.part('board', () => m.box({ x: s < 0 ? [-1.95, -1.05] : [1.05, 1.95], y: [y + 0.28, y + 0.55], z: [-0.7, -0.66], bevel: 0.01, mat: pale, over: 'floor', tag: 'board' }));
    m.part('desks', () => { for (let i = 0; i < 4; i++) { const x = s * (0.82 + i * 0.38); m.box({ x: [x - 0.13, x + 0.13], y: [y + 0.17, y + 0.2], z: [z - 0.1, z + 0.12], bevel: 0.008, mat: pale, over: ['floor', 'board'], tag: 'desk' }); for (const e of [-0.1, 0.1]) m.rod([x + e, y, z + 0.08], [x + e, y + 0.17, z + 0.08], 0.013, pale, { over: ['floor', 'board', 'desk'] }); } });
  }
  m.part('stairs', () => { for (let i = 0; i < 7; i++) m.box({ x: [-0.42, 0.42], y: [0.1 + i * 0.1, 0.2 + i * 0.1], z: [0.75 - (i + 1) * 0.1, 0.75 - i * 0.1], bevel: 0.006, mat: pale, over: ['floor', 'desk', 'board'], tag: `step${i}` }); });
  m.part('bell', () => m.move(at(0, 2.66, 0.65), () => { m.ball({ at: [0, -0.02, 0], r: 0.055, mat: pale, tag: 'clapper' }); turned(m, smooth([[0.26, 0], [0.25, 0.04], [0.17, 0.12], [0.14, 0.26], [0.08, 0.34], [0.001, 0.36]], 24), { n: 40, mat: pale }); }));
}

export const views = {
  topics: ['school building', 'school buildings', 'a school', 'schools'],
  whole: { says: 'A school is where children learn together.' },
  parts: {
    says: 'The school is a big building with lots of windows. The clock tells you when to go in.',
    shows: [
      { name: 'Flag', hue: 'orange', of: [(s) => s.part === 'tower' && !['tower', 'cap', 'spire'].includes(s.tag)], tells: 'It flies at the top.', at: [0.42, 3.74, 0.73] },
      { name: 'Clock', hue: 'amber', of: ['clock'], tells: 'It tells you the time.', at: [0, 2.06, 1.11] },
      { name: 'Tower', hue: 'purple', of: ['tower'], tells: 'It is the tallest part.', at: [-0.31, 1.41, 0.71] },
      { name: 'Roof', hue: 'blue', of: ['roof'], tells: 'It keeps the rain out.', at: [-1.45, 1.64, -0.56] },
      { name: 'Windows', hue: 'cyan', of: ['windows'], tells: 'They let the light in.', at: [-1.69, 0.35, 0.29] },
      { name: 'Door', hue: 'pink', of: ['door'], tells: 'It is where you go in.', at: [-0.06, 0.28, 1.24] },
    ],
  },
  inside: {
    says: 'There are classrooms upstairs and downstairs. Each has a board and desks.',
    build: () => { const m = build(); rooms(m); return m; },
    shows: [
      { name: 'Bell', hue: 'orange', of: ['bell'], tells: 'It rings when school starts.', at: [0, 2.77, 0.64] },
      { name: 'Board', hue: 'purple', of: ['board'], tells: 'It is where the teacher writes.', at: [-1.61, 1.1, -1.36] },
      { name: 'Desks', hue: 'cyan', of: ['desks'], tells: 'They are where the children work.', at: [-1.89, 0.13, -0.12] },
      { name: 'Stairs', hue: 'pink', of: ['stairs'], tells: 'They go up to the next floor.', at: [0, 0.41, 0.41] },
      { name: 'Floors', hue: 'blue', of: ['floors'], tells: 'They hold up the rooms.', at: [-1.99, -0.02, -0.69] },
    ],
  },
};
