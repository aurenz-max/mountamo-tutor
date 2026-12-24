/**
 * Harbour: a small cargo ship lying at a quay, a crane whose arm reaches out over both, and containers in four colours, each a
 * layer of its own that the page moves. The camera stands far away with a long lens, so a container looks the same wherever
 * it stands. Metres; the ship's deck is y = 0 along z = 0; the quay's top is QUAY.y at z = QUAY.z. The ship's bow is on the left.
 */
import { Model, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { glassDark } from '../../kit/parts.mjs';
import { mesh } from '../../kit/shapes.mjs';

export const night = true;
export const view = { from: [-40, 84, 176], to: [0, 0, 4], fov: 17, size: 1600 };
export const QUAY = { y: -2.6, z: 13.5 }, BEAM = 12.4, SEA = -5.4;
const navy = paint('#27344b', 0.5), hull = paint('#17407f', 0.6, 0.1), low = paint('#b3262d', 0.45, 0.1), white = paint('#e6ecf4', 0.6), deck = paint('#66748a', 0.2, 0.2), amber = paint('#f0a41a', 0.6, 0.15);
const piece = (build, motion = {}) => ({ motion: { seconds: 2, frames: 2, ...motion, build: (t) => { const m = new Model(); m.time = t; build(m, t); return m; } } });

export const layers = {
  sea: piece(sea, { seconds: 6, frames: 8 }),
  crane: piece(crane),
  ship: piece(ship),
  quay: piece(quay),
  arm: piece(arm),
  hoist: piece(hoist),
  grab: piece(grab),
  'box-red': piece((m) => box(m, '#d0312c')),
  'box-blue': piece((m) => box(m, '#1f6fe0')),
  'box-yellow': piece((m) => box(m, '#f0b010')),
  'box-green': piece((m) => box(m, '#1c9a58')),
};

const WAVES = 3, GAP = 8;
function sea(m, t) {
  m.part('sea', () => {
    m.ext({ pts: [[-74, 98], [80, 98], [80, -10], [-74, -10]], axis: 'y', from: SEA - 0.4, to: SEA, mat: { color: '#052248', gloss: 0.25 }, tag: 'sea', noShadow: true });
    const slide = ((t * WAVES) % 1) * GAP, foam = { color: '#3f86b8', gloss: 0.3 };
    for (const [z, most] of [[-73, 1.9], [-66, 1.6], [-59, 2.1], [-52, 1.5], [-46, 2.2], [-40, 1.8], [-34, 1.5], [-29, 1.9], [-24, 1.6], [-19, 2.2], [-13.5, 1.9], [-9, 2.3]]) for (let i = 0; i < 14; i++) {
      const from = -56 + ((-z * 1.7) % GAP), x = from + i * GAP + slide; if (from + (i + 1) * GAP > 58) continue;
      const k = Math.max(0.12, Math.min(1, (x - from) / 8, (from + 14 * GAP - x) / 8)), l = most * k, w = (q) => -z + q * k;
      m.ext({ pts: [[x - l, w(0)], [x - l * 0.4, w(-0.16)], [x + l * 0.5, w(-0.13)], [x + l, w(0)], [x + l * 0.4, w(0.1)], [x - l * 0.4, w(0.08)]], axis: 'y', from: SEA, to: SEA + 0.02, mat: foam, over: 'sea', noShadow: true, loop: WAVES });
    }
  });
}

/** Two legs and a long beam behind the ship, with a rail on it for the trolley. */
function crane(m) {
  const z = -9;
  m.part('crane', () => {
    for (const x of [-27, 28]) {
      for (const s of [-1, 1]) m.ext({ pts: [[x + s * 2.2, SEA], [x + s * 2.2 + 0.8 * s, SEA], [x + s * 0.9 + 0.5 * s, BEAM], [x + s * 0.9, BEAM]].sort(() => 0), from: z - 0.5, to: z + 0.5, bevel: 0.06, mat: amber, noShadow: true, tag: 'leg' });
      for (const y of [-1, 4.4, 8.8]) m.box({ x: [x - 2.2 + (y + 5) * 0.07, x + 2.2 - (y + 5) * 0.07], y: [y, y + 0.5], z: [z - 0.3, z + 0.3], bevel: 0.05, mat: amber, noShadow: true });
    }
    m.box({ x: [-31, 32], y: [BEAM, BEAM + 1.5], z: [z - 0.7, z + 0.7], bevel: 0.1, mat: amber, tag: 'beam', over: 'leg', noShadow: true });
    for (let i = 0; i < 20; i++) { const x = -30 + i * 3.1; m.paint({ p: [[x, BEAM + 0.2, z + 0.7], [x + 1.55, BEAM + 1.3, z + 0.7], [x + 3.1, BEAM + 0.2, z + 0.7]], n: [0, 0, 1], mat: paint('#8a5a08', 0.3), width: 0.16 }); }
    m.box({ x: [-31, 32], y: [BEAM - 0.22, BEAM], z: [z + 0.5, z + 1.0], mat: M.steel, over: 'beam', noShadow: true });
  });
}
/** The arm slides along the beam: built with its middle at x = 0, it reaches from the beam to over the quay. */
function arm(m) {
  m.part('arm', () => {
    m.box({ x: [-1.5, 1.5], y: [BEAM - 0.5, BEAM + 2.2], z: [-9.9, -7.4], bevel: 0.14, mat: navy, noShadow: true, tag: 'cab' });
    m.box({ x: [-0.55, 0.55], y: [BEAM + 0.3, BEAM + 1.3], z: [-7.4, 17.6], bevel: 0.08, mat: amber, noShadow: true, tag: 'arm', over: 'cab' });
    for (let i = 0; i < 12; i++) m.paint({ p: [[-0.55, BEAM + 0.4, -7 + i * 2], [-0.55, BEAM + 1.2, -6 + i * 2], [-0.55, BEAM + 0.4, -5 + i * 2]], n: [-1, 0, 0], mat: paint('#8a5a08', 0.3), width: 0.14 });
    m.box({ x: [-0.6, 0.6], y: [BEAM + 0.2, BEAM + 1.4], z: [17.4, 17.8], bevel: 0.05, mat: M.steel, noShadow: true, over: 'arm' });
  });
}
/** Runs along the arm: built with its middle at x = 0, z = 0. The cables hang from y = BEAM - 0.9. */
function hoist(m) {
  m.part('hoist', () => m.box({ x: [-1.3, 1.3], y: [BEAM - 0.9, BEAM + 0.3], z: [-1, 1], bevel: 0.16, mat: navy, noShadow: true }));
}
/** What holds a container by its top corners. Its underside is y = 3.05, the top of a container standing at y = 0. */
function grab(m) {
  m.part('grab', () => {
    m.box({ x: [-2.5, 2.5], y: [3.12, 3.42], z: [-1.4, 1.4], bevel: 0.06, mat: amber, noShadow: true, tag: 'grab' });
    m.box({ x: [-1.1, 1.1], y: [3.42, 4.0], z: [-0.7, 0.7], bevel: 0.08, mat: navy, noShadow: true, over: 'grab' });
    for (const x of [-2.42, 2.2]) m.box({ x: [x, x + 0.22], y: [2.75, 3.3], z: [1.32, 1.52], bevel: 0.03, mat: M.steel, noShadow: true, over: 'grab' });
  });
}

/** A container 5 m long, its middle at x = 0, z = 0, standing at y = 0. */
function box(m, colour) {
  const mat = paint(colour, 0.42, 0.1), dark = paint('#0b1020', 0.1);
  m.part('box', () => {
    m.box({ x: [-2.5, 2.5], y: [0.02, 3.02], z: [-1.5, 1.5], bevel: 0.07, mat, tag: 'box' });
    for (let i = 0; i < 9; i++) m.paint({ p: rect(-2.05 + i * 0.47, 0.35, -1.9 + i * 0.47, 2.7).map(p => [...p, 1.5]), n: [0, 0, 1], mat: dark, opacity: 0.22 });
    for (const [z, w] of [[-0.75, 0.07], [0, 0.12], [0.75, 0.07]]) m.paint({ p: [[-2.5, 0.3, z], [-2.5, 2.75, z]], n: [-1, 0, 0], mat: dark, width: w, opacity: 0.5 });
    for (const y of [0.02, 2.8]) for (const x of [-2.52, 2.3]) m.box({ x: [x, x + 0.22], y: [y, y + 0.22], z: [1.3, 1.53], bevel: 0.02, mat: M.steel, noShadow: true, over: 'box' });
  });
}

function ship(m) {
  const W = 3.9, BOW = -24, STERN = 26, rise = (x) => 1.9 * Math.max(0, (-18.4 - x) / 6) ** 1.5;
  const half = (x, v) => { const b = BOW - 1 + 1.6 * (1 - v), u = Math.max(0, Math.min(1, (x - b) / (10 - 2 * v))); return W * Math.sin((u * Math.PI) / 2) ** (0.95 - 0.35 * v); };
  const at = (x, v) => SEA + 0.1 + (0.9 + rise(x) - SEA - 0.1) * v; // the hull's edge stands 0.9 m over the deck
  const xs = (v) => { const b = BOW - 1 + 1.6 * (1 - v); return Array.from({ length: 37 }, (_, i) => b + (i / 36) ** 1.3 * (STERN - b)); };
  const wall = (s, v0, v1, mat, more) => mesh(m, Array.from({ length: 5 }, (_, k) => { const v = v0 + ((v1 - v0) * k) / 4; return xs(v).map(x => [x, at(x, v), s * Math.max(0.03, half(x, v))]); }), { mat, ring: false, noShadow: true, ...more });
  m.part('hull', () => {
    wall(-1, 0, 1, hull, { tag: 'far' });
    mesh(m, [-1, 1].map(s => xs(1).map(x => [x, rise(x) * 0.9 - 0.02, s * Math.max(0.03, half(x, 1) - 0.05)])), { mat: deck, ring: false, over: 'far', tag: 'deck', noShadow: true });
  });
  m.part('house', () => {
    m.box({ x: [18.2, 24.6], y: [0, 6.6], z: [-3.2, 3.2], bevel: 0.12, mat: white, tag: 'house', over: 'deck' });
    for (const y of [1.6, 3.9]) for (let i = 0; i < 4; i++) m.ext({ pts: circle(0.42, 26, 19.4 + i * 1.33, y + 0.5), from: 3.2, to: 3.24, mat: glassDark, on: 'house' });
    m.box({ x: [17.6, 23.6], y: [6.6, 9.1], z: [-3.9, 3.9], bevel: 0.14, mat: white, tag: 'top', over: 'house' });
    m.ext({ pts: rect(-3.6, 7.35, 3.6, 8.65), axis: 'x', from: 17.55, to: 17.6, mat: glassDark, on: 'top' });
    m.ext({ pts: rect(17.95, 7.35, 23.2, 8.65), from: 3.9, to: 3.94, mat: glassDark, on: 'top' });
    m.box({ x: [21.4, 23.6], y: [9.1, 11.0], z: [-1.2, 1.2], bevel: 0.2, mat: hull, over: 'top', tag: 'funnel' });
    m.box({ x: [21.36, 23.64], y: [10.0, 10.5], z: [-1.24, 1.24], bevel: 0.16, mat: low, over: 'funnel' });
    m.rod([-21.6, 0.4, 0], [-21.6, 5.6, 0], 0.16, white, { n: 12, over: 'deck', noShadow: true }); m.rod([-21.6, 4.6, -0.8], [-21.6, 4.6, 0.8], 0.09, white, { n: 8, noShadow: true });
  });
  m.part('hull', () => {
    wall(1, 0, 0.22, low, { over: 'house', tag: 'near' }); wall(1, 0.22, 1, hull, { over: 'house', tag: 'near' });
    wall(1, 0.215, 0.25, white, { on: 'near' }); wall(1, 0.94, 1, white, { on: 'near' });
  });
}

function quay(m) {
  const z0 = QUAY.z - 5.4, z1 = 38, stone = paint('#27334a', 0.1), edge = paint('#5b6b85', 0.2);
  m.part('quay', () => {
    m.box({ x: [-60, 60], y: [SEA - 6, QUAY.y - 0.02], z: [z0, z1], mat: stone, tag: 'quay', noShadow: true });
    m.box({ x: [-60, 60], y: [QUAY.y - 0.3, QUAY.y + 0.12], z: [z0 - 0.1, z0 + 0.7], bevel: 0.05, mat: edge, over: 'quay', tag: 'edge', noShadow: true });
    for (let i = 0; i < 20; i++) m.paint({ p: [[-57 + i * 6, QUAY.y - 0.02, z0 + 0.7], [-57 + i * 6, QUAY.y - 0.02, z1]], n: [0, 1, 0], mat: paint('#1a2438', 0.1), width: 0.1 }, m.solids.find(s => s.tag === 'quay'));
    for (const x of [-25, 0, 25]) { m.rod([x, QUAY.y, z0 + 0.35], [x, QUAY.y + 0.75, z0 + 0.35], 0.3, M.graphite, { n: 20, over: 'edge', noShadow: true, tag: 'post' }); m.rod([x, QUAY.y + 0.75, z0 + 0.35], [x, QUAY.y + 0.95, z0 + 0.35], 0.46, M.graphite, { n: 20, bevel: 0.05, over: 'post', noShadow: true }); }
  });
}
