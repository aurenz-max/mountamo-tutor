/**
 * The library's machines in pieces, seen from the side, for activities in which a machine bends, tips or carries (the kit's `Machine`).
 * One camera, far away and only a little to the front and above, looks at every piece. So a piece turned about its pin on the
 * page looks as it would if the real one had turned, and pieces of one machine fit together.
 * Metres. A machine faces left here, as in the library, and the pictures are turned round to face right.
 * Named `<group>/<piece>`: a group is one file, public/drawn-scenes/machines-<group>.json, so an activity loads only the machines it shows.
 * pins: the places a page can hold a piece by; `o` is the machine's own [0, 0, 0].
 */
import { Model, at, circle, rect, round, vertsOf } from '../kit/solids.mjs';
import { M, paint } from '../kit/materials.mjs';
import { cabOver, chassis, face, glassDark, pin, vents, wheel } from '../kit/parts.mjs';
import { build as excavator } from '../specs/excavator/model.mjs';
import { build as dumpTruck } from '../specs/dump-truck/model.mjs';
import { build as pickup } from '../specs/pickup-truck/model.mjs';
import { build as car } from '../specs/car/model.mjs';
import { build as craneTruck } from '../specs/crane-truck/model.mjs';

const D = Math.PI / 180, YAW = 13 * D, PITCH = 8 * D, FAR = 400;
/** Pixels to a metre at size 1000 are worked out by the script from this camera. */
export const view = { from: [-Math.sin(YAW) * Math.cos(PITCH) * FAR, Math.sin(PITCH) * FAR, Math.cos(YAW) * Math.cos(PITCH) * FAR], to: [0, 0, 0], fov: 1, size: 1000 };

/** The camera looks a little from above, so a long truck would run downhill on the page. This much of a slope is taken out again. */
export const LEVEL = Math.sin(PITCH) * Math.tan(YAW);

const make = (fn) => { const m = new Model(); fn(m); return m; };
/** Only the pieces of a model that pass, and not what was fixed to a piece that is left out. */
const only = (m, test) => { const kept = new Set(); m.solids = m.solids.filter(s => { const yes = test(s) && (s.host === undefined || kept.has(s.host)); if (yes) kept.add(s.id); return yes; }); return m; };
const of = (...names) => (s) => names.includes(s.part) && !s.ram;
const near = (s) => Math.max(...vertsOf(s).map(p => p[2])) > 0;
const PAINT = { red: '#b3141c', blue: '#1d4fc4', yellow: '#e0a010', green: '#12824a', teal: '#128a9c', orange: '#e0620c' };
const RED = '#b3141c';
const repaint = (m, color) => { const mat = paint(PAINT[color], 0.58, 0.3); for (const s of m.solids) if (s.mat.color === RED) s.mat = mat; return m; };

export const parts = {};

// ── The excavator: what stands on the ground, then the arm in three pieces, each lying at the angle it is most often seen at ──
const POSE = { boom: 45, stick: -60, bucket: -130 }, HEEL = [-0.16, 1.78, 0];
const alongArm = (deg, l, from) => [from[0] - l * Math.cos(deg * D), from[1] + l * Math.sin(deg * D), 0];
const ELBOW = alongArm(POSE.boom, 5.7, HEEL), WRIST = alongArm(POSE.stick, 2.9, ELBOW);
const dig = (load) => excavator({ ...POSE, load });
parts['digger/tracks'] = { build: () => only(dig(false), of('tracks', 'undercarriage')) };
parts['digger/house'] = { build: () => only(dig(false), of('body', 'counterweight', 'cab', 'cab-glass')), pins: { heel: HEEL } };
parts['digger/boom'] = { build: () => only(dig(false), of('boom')), pins: { heel: HEEL, tip: ELBOW }, turned: POSE.boom };
parts['digger/stick'] = { build: () => only(dig(false), of('stick')), pins: { heel: ELBOW, tip: WRIST }, turned: POSE.stick };
parts['digger/bucket'] = { build: () => only(dig(false), (s) => of('bucket')(s) && inBucket(s)), pins: { heel: WRIST }, turned: POSE.bucket };
parts['digger/bucket-full'] = { build: () => only(dig(true), (s) => of('bucket', 'load')(s) && inBucket(s)), pins: { heel: WRIST }, turned: POSE.bucket };
/** The bars and pins that join the stick to the bucket move by themselves, so a page draws them. The bucket hangs under the wrist. */
function inBucket(s) { const v = vertsOf(s), mid = [0, 1].map(i => v.reduce((a, p) => a + p[i], 0) / v.length); return mid[1] < WRIST[1] + 0.05 || Math.hypot(mid[0] - WRIST[0], mid[1] - WRIST[1]) < 0.2; }

// ── Trucks: a cab and its frame, wheels that turn, and beds of the length an activity needs ──
const CAB = ['cab', 'fenders', 'grille', 'lights', 'exhaust', 'mirrors'];
for (const color of ['red', 'blue', 'yellow']) parts[`truck/cab-${color}`] = { build: () => repaint(only(dumpTruck({ tip: 0 }), of(...CAB)), color), pins: { back: [-0.56, 1.0, 0] } };
parts['truck/wheel'] = { build: () => make(m => wheel(m, { x: 0, r: 0.5, z: 1.2, width: 0.3 })), pins: { hub: [0, 0.5, 1.2] } };
parts['truck/far-wheel'] = { build: () => make(m => wheel(m, { x: 0, r: 0.5, z: 1.2, side: -1, width: 0.34 })), pins: { hub: [0, 0.5, -1.2] } };
/** A rail to stretch to any length: the frame a cab and a bed stand on. */
parts['truck/rail'] = { build: () => make(m => chassis(m, -2, 2)) };
/** A flat-fronted cab, for the trucks that are mostly bed. Its back is at x = 0. */
const flatCab = (color) => make(m => {
  const mat = paint(PAINT[color], 0.6, 0.2);
  cabOver(m, { F: -1.95, B: 0, lo: 0.62, hi: 2.75, w: 1.08, belt: 1.65, mat, arch: { x: -0.98, y: 0.5, r: 0.62 } });
  face(m, { F: -1.95, w: 1.08, y0: 0.9, y1: 1.34, bumper: [0.45, 0.8] });
});
for (const color of ['blue', 'red', 'green', 'teal']) parts[`${{ teal: 'van', green: 'loader' }[color] ?? 'truck'}/flat-cab-${color}`] = { build: () => flatCab(color), px: color === 'green' || color === 'teal' ? 120 : undefined, pins: { back: [0, 0.62, 0], hub: [-0.98, 0.5, 1.2] } };

/**
 * A dump truck's steel box with its near side cut low, so everything in it shows. In two pieces: what is behind the load and what is
 * in front of it. `o` is the floor's back corner.
 */
const steel = paint('#8792a3', 0.4, 0.2), rib = paint('#6f7a8b', 0.4, 0.2), inside = paint('#4b5566', 0.3, 0.3), W = 1.15;
const bedBack = (L) => make(m => {
  m.box({ x: [-L, 0.05], y: [-0.08, 0], z: [-W, W], mat: inside });
  m.box({ x: [-L, 0], y: [0, 1.35], z: [-W, -W + 0.06], bevel: 0.01, mat: inside });
});
const bedFront = (L) => make(m => {
  m.box({ x: [-L, 0.05], y: [-0.36, -0.08], z: [-0.4, 0.4], bevel: 0.02, mat: M.frame });
  m.box({ x: [-L - 0.08, -L], y: [-0.08, 1.5], z: [-W, W], bevel: 0.015, mat: steel });
  m.ext({ pts: [[-L - 0.95, 1.56], [-L - 0.95, 1.64], [-L, 1.64], [-L, 1.5], [-L - 0.08, 1.5]], from: -W + 0.02, to: W - 0.02, bevel: 0.012, mat: steel });
  m.box({ x: [-L, 0], y: [-0.08, 0.3], z: [W - 0.06, W], bevel: 0.01, mat: steel });
  m.box({ x: [-L, 0.02], y: [0.26, 0.35], z: [W - 0.06, W + 0.08], bevel: 0.02, mat: rib });
});
/** The lengths activities use, in metres. */
export const BEDS = [3.5, 3.9, 4.8, 5.2, 6.8, 8.5];
for (const L of BEDS) { parts[`truck/bed-${L}-back`] = { build: () => bedBack(L) }; parts[`truck/bed-${L}-front`] = { build: () => bedFront(L) }; }

// ── The crane truck, and its boom in sections that slide out of each other ──
const crane = () => craneTruck(0.9), CRANE_HEEL = [1.2, 2.5, 0];
parts['crane/base'] = { build: () => only(crane(), (s) => of('frame', 'cab', 'grille', 'wheels', 'lights')(s)), pins: { heel: CRANE_HEEL } };
parts['crane/top'] = { build: () => only(craneTop(), of('turntable', 'crane-cab')), pins: { heel: CRANE_HEEL } };
/** The part that turns, square to the truck. */
function craneTop() { return craneTruck(0.42); }
[0.34, 0.28, 0.225, 0.18].forEach((h, i) => { parts[`crane/boom-${i + 1}`] = { turned: 45, pins: { heel: [0, 0, 0], tip: alongArm(45, 4.6, [0, 0, 0]) }, build: () => make(m => m.move(at(0, 0, 0, 180 - 45), () => {
  const yellow = paint('#e8a812', 0.55, 0.3);
  m.ext({ pts: rect(-0.35, -h, 4.6, h), from: -h * 0.85, to: h * 0.85, bevel: 0.03, mat: yellow });
  m.ext({ pts: rect(4.48, -h - 0.035, 4.6, h + 0.035), from: -h * 0.85 - 0.035, to: h * 0.85 + 0.035, bevel: 0.015, mat: M.graphite });
  if (i === 3) { for (const z of [-0.2, 0.14]) m.ext({ pts: round([[4.6, -0.2], [5.2, 0.05], [5.2, 0.32], [4.6, 0.25]], 0.1), from: z, to: z + 0.06, bevel: 0.015, mat: yellow }); }
})) }; });
parts['crane/hook'] = { pins: { rope: [0, 0.42, 0] }, build: () => make(m => {
  m.box({ x: [-0.16, 0.16], y: [0, 0.42], z: [-0.13, 0.13], bevel: 0.05, r: 0.06, mat: M.red });
  m.ext({ pts: round([[0.05, 0], [0.05, -0.12], [0.16, -0.22], [0.1, -0.38], [-0.08, -0.38], [-0.14, -0.26], [-0.06, -0.24], [-0.02, -0.3], [0.05, -0.29], [0.07, -0.22], [-0.05, -0.12], [-0.05, 0]], 0.03), from: -0.04, to: 0.04, bevel: 0.012, mat: M.steel, convex: false });
}) };

// ── The road roller: one smooth steel drum in front, two tyres behind. About 12 tons ──
const ROLLER = paint('#e0620c', 0.55, 0.3), HUB = [-3.95, 0.78, 1.05];
parts['roller/body'] = { pins: { drum: HUB }, build: () => make(m => {
  for (const side of [-1, 1]) wheel(m, { x: -1.05, r: 0.76, z: 1.05, side, width: 0.5, dish: ROLLER });
  m.part('body', () => {
    m.box({ x: [-2.6, -0.1], y: [0.7, 1.0], z: [-0.5, 0.5], bevel: 0.03, mat: M.frame });
    m.ext({ pts: round([[-0.05, 0.95], [-0.05, 1.7], [-0.25, 1.92], [-1.5, 1.92], [-1.5, 0.95]], [0.1, 0.12, 0.12, 0.04, 0.04]), from: -0.72, to: 0.72, bevel: 0.06, mat: ROLLER });
    vents(m, -1.2, 1.35, -0.4, 1.75, 0.72, 5);
    m.box({ x: [-2.75, -1.5], y: [1.0, 1.32], z: [-0.8, 0.8], bevel: 0.04, mat: M.graphite });
    m.box({ x: [-2.05, -1.62], y: [1.32, 1.5], z: [-0.3, 0.3], bevel: 0.04, r: 0.05, mat: M.seat });
    m.move(at(-1.64, 1.45, 0, -8), () => m.box({ x: [0, 0.12], y: [0, 0.6], z: [-0.28, 0.28], bevel: 0.04, r: 0.05, mat: M.seat }));
    m.rod([-2.62, 1.32, 0], [-2.5, 1.95, 0], 0.06, M.black, { n: 12 });
    m.move(at(-2.47, 1.97, 0, -20), () => m.ext({ pts: circle(0.24, 28), holes: [circle(0.19, 24)], axis: 'y', from: 0, to: 0.05, bevel: 0.01, mat: M.black }));
    // The roof on its four posts.
    for (const z of [-0.74, 0.68]) for (const x of [-2.7, -1.5]) m.box({ x: [x, x + 0.08], y: [1.32, 2.85], z: [z, z + 0.06], bevel: 0.01, mat: M.graphite });
    m.ext({ pts: round(rect(-2.95, -0.9, -1.2, 0.9), 0.12), axis: 'y', from: 2.85, to: 2.97, bevel: 0.03, mat: ROLLER });
    m.rod([-1.4, 2.97, 0.5], [-1.4, 3.12, 0.5], 0.07, M.amber, { bevel: 0.02 });
  });
}) };
parts['roller/yoke'] = { pins: { drum: HUB }, build: () => make(m => {
  m.part('yoke', () => {
    m.ext({ pts: round([[-4.95, 0.62], [-4.95, 0.98], [-2.6, 0.98], [-2.6, 0.62]], 0.08), from: 1.06, to: 1.2, bevel: 0.03, mat: ROLLER });
    m.box({ x: [-4.95, -4.83], y: [0.62, 0.98], z: [-1.2, 1.06], bevel: 0.02, mat: ROLLER });
    m.box({ x: [-2.95, -2.6], y: [0.62, 1.2], z: [-1.2, 1.06], bevel: 0.03, mat: ROLLER });
    m.ext({ pts: circle(0.2, 28, HUB[0], HUB[1]), from: 1.2, to: 1.27, bevel: 0.02, mat: M.steel });
  });
}) };
parts['roller/drum'] = { pins: { drum: HUB }, build: () => make(m => m.part('drum', () => {
  m.ext({ pts: circle(0.78, 64, HUB[0], HUB[1]), from: -1.05, to: 1.0, bevel: 0.03, mat: { color: '#aab2bf', metal: 1, gloss: 0.7 } });
  m.ext({ pts: circle(0.68, 48, HUB[0], HUB[1]), from: 1.0, to: 1.02, bevel: 0.01, mat: M.dark });
})) };
/** The drum's end, which turns. */
parts['roller/face'] = { pins: { drum: HUB }, build: () => make(m => m.part('drum', () => {
  m.ext({ pts: circle(0.62, 48, HUB[0], HUB[1]), from: 1.02, to: 1.04, bevel: 0.01, mat: M.graphite });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; m.ext({ pts: circle(0.09, 20, HUB[0] + 0.42 * Math.cos(a), HUB[1] + 0.42 * Math.sin(a)), from: 1.04, to: 1.06, bevel: 0.01, mat: M.steel }); }
})) };

// ── Whole vehicles seen from the side ──
parts['cars/dump-truck'] = { build: () => only(dumpTruck({ tip: 0 }), (s) => s.part !== 'load') };
parts['cars/pickup-truck'] = { build: () => { const m = pickup(); m.solids = m.solids.filter(s => s.tag !== 'crate'); return m; } };
parts['cars/car'] = { build: () => car() };
const wood = paint('#a9692f', 0.2), yellow = paint('#e8a812', 0.6, 0.15), teal = paint('#128a9c', 0.6, 0.1), green = paint('#12824a', 0.5, 0.2), darkGreen = paint('#0d6a3b', 0.5, 0.2);
const wheels = (m, ...xs) => { for (const side of [-1, 1]) for (const x of xs) wheel(m, { x, z: 1.12, side, width: 0.32 }); };
/** A flat bed of planks from x = 0 back to L, with a steel edge. */
const deck = (m, L, y = 1.06) => m.part('deck', () => {
  m.box({ x: [0.06, L], y: [y, y + 0.16], z: [-1.2, 1.2], bevel: 0.02, mat: steel, tag: 'deck' });
  for (let i = 0, n = Math.round(L / 0.42); i < n; i++) m.box({ x: [0.06 + (i * (L - 0.06)) / n, 0.04 + ((i + 1) * (L - 0.06)) / n], y: [y + 0.16, y + 0.2], z: [-1.2, 1.2], mat: wood, over: 'deck' });
  m.box({ x: [0.0, 0.08], y: [y, y + 1.1], z: [-1.1, 1.1], bevel: 0.02, mat: steel });
});
parts['loader/wheel'] = { ...parts['truck/wheel'], px: 120 };
parts['van/wheel'] = parts['loader/wheel'];
parts['loader/flatbed'] = { px: 120, build: () => make(m => { chassis(m, -0.3, 7.9); wheels(m, 5.2, 6.8); deck(m, 8.1); }), pins: { top: [0, 1.26, 1.2] } };
parts['cars/flatbed-truck'] = { build: () => { const m = flatCab('blue'); chassis(m, -0.2, 4.4); wheels(m, -0.98, 3.4); deck(m, 4.6); return m; }, pins: { top: [0, 1.26, 1.2] } };
parts['cars/box-truck'] = { build: () => { const m = flatCab('red'); chassis(m, -0.2, 4.7); wheels(m, -0.98, 3.0, 4.1); m.part('box', () => { m.box({ x: [0.08, 5.0], y: [1.06, 3.2], z: [-1.2, 1.2], bevel: 0.05, mat: yellow }); for (const y of [1.06, 3.06]) m.box({ x: [0.08, 5.0], y: [y, y + 0.14], z: [1.2, 1.23], bevel: 0.01, mat: paint('#b97f08', 0.5) }); }); return m; } };
/** A wrecker: its boom leans over the back with a hook on a rope. */
parts['cars/tow-truck'] = { px: 100, build: () => {
  const m = repaint(only(dumpTruck({ tip: 0 }), (s) => [...CAB, 'wheels', 'frame'].includes(s.part)), 'yellow');
  m.part('deck', () => {
    m.box({ x: [-0.35, 3.95], y: [1.06, 1.24], z: [-1.15, 1.15], bevel: 0.03, mat: steel });
    m.box({ x: [-0.35, 1.0], y: [1.24, 1.8], z: [-1.1, 1.1], bevel: 0.05, mat: yellow });
    for (const z of [-1.15, 1.09]) m.box({ x: [1.0, 3.9], y: [1.24, 1.42], z: [z, z + 0.06], bevel: 0.015, mat: yellow });
  });
  m.part('boom', () => {
    for (const z of [-0.36, 0.28]) m.ext({ pts: round([[1.1, 1.24], [2.3, 1.24], [1.9, 2.1], [1.55, 2.1]], 0.08), from: z, to: z + 0.08, bevel: 0.015, mat: M.red });
    m.move(at(1.7, 1.9, 0, 32), () => { m.ext({ pts: rect(-0.3, -0.16, 3.0, 0.16), from: -0.2, to: 0.2, bevel: 0.03, mat: M.red }); m.ext({ pts: circle(0.16, 24, 3.0, 0), from: -0.1, to: 0.1, bevel: 0.02, mat: M.steel }); });
    m.rod([4.32, 1.75, 0], [4.32, 3.4, 0], 0.025, M.steel, { n: 6 });
    m.move(at(4.32, 1.75), () => m.ext({ pts: round([[0.05, 0], [0.05, -0.12], [0.16, -0.22], [0.1, -0.38], [-0.08, -0.38], [-0.14, -0.26], [-0.06, -0.24], [-0.02, -0.3], [0.05, -0.29], [0.07, -0.22], [-0.05, -0.12], [-0.05, 0]], 0.03), from: -0.05, to: 0.05, bevel: 0.012, mat: M.steel, convex: false }));
  });
  m.part('lights', () => m.box({ x: [-1.35, -0.95], y: [2.97, 3.12], z: [-0.6, 0.6], bevel: 0.03, mat: M.amber }));
  return m;
} };
/** The closed box of a trash truck, to stretch to the size an activity needs. */
parts['truck/trash-body'] = { px: 100, build: () => make(m => m.part('body', () => {
  m.ext({ pts: round([[0, 0], [2.6, 0], [2.6, 2.6], [2.1, 3.1], [0, 3.1]], [0.05, 0.03, 0.3, 0.3, 0.12]), from: -1.1, to: 1.1, bevel: 0.06, mat: green, crease: 40 });
  for (const x of [0.12, 0.88, 1.64, 2.4]) m.box({ x: [x, x + 0.12], y: [0.1, 2.5], z: [1.1, 1.17], bevel: 0.025, mat: darkGreen });
  m.box({ x: [0.05, 2.58], y: [0.04, 0.18], z: [1.1, 1.17], bevel: 0.02, mat: darkGreen });
})) };
/** The bun van's box with its side rolled up: 4.2 m long, and the opening shows a dark inside. */
parts['van/box'] = { px: 120, pins: { front: [0, 0.5, 1.1] }, build: () => make(m => m.part('box', () => {
  m.box({ x: [0.02, 4.2], y: [0.5, 3.75], z: [-1.1, -1.04], mat: inside });
  m.box({ x: [0.02, 4.2], y: [0.5, 0.95], z: [-1.04, 1.04], mat: inside });
  m.box({ x: [4.14, 4.2], y: [0.95, 3.69], z: [-1.04, 1.04], mat: inside });
  m.box({ x: [0.02, 0.08], y: [0.5, 3.69], z: [-1.04, 1.04], bevel: 0.01, mat: teal });
  m.ext({ pts: round(rect(0.02, 0.5, 4.2, 3.75), 0.08), holes: [round(rect(0.42, 1.04, 3.8, 3.42), 0.1)], from: 1.04, to: 1.1, bevel: 0.02, mat: teal });
  m.box({ x: [0.0, 4.22], y: [3.7, 3.82], z: [-1.12, 1.12], bevel: 0.04, mat: paint('#dfe6ee', 0.5) });
  m.box({ x: [0.02, 4.2], y: [0.5, 0.66], z: [1.1, 1.15], bevel: 0.015, mat: M.graphite });
  for (const x of [0.2, 4.0]) for (let i = 0; i < 6; i++) m.ext({ pts: circle(0.025, 10, x, 0.95 + i * 0.48), from: 1.1, to: 1.115, mat: M.chrome });
})) };
