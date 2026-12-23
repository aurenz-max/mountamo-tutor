/** What stands and walks on the farm. Animals and machines are the picture library's own drawings; props.mjs adds the rest. */
import * as props from './props.mjs';

const walk = { order: { LH: 0, LF: 0.24, RH: 0.5, RF: 0.74 }, down: 0.63 };
/** An animal on four legs: it walks, stands (tail and ears moving), grazes, and lies down to sleep. */
const four = (graze, lie, more = {}) => ({ legs: walk, graze, lie, clips: { move: { frames: 14, seconds: 1.2 }, stand: { frames: 5, seconds: 5, from: 'stand' }, graze: { frames: 3, seconds: 4, from: 'graze' }, ...(lie && { lie: { frames: 2, seconds: 6, from: 'lie' } }) }, ...more });
const bird = (hold, graze, more = {}) => ({ hold, graze, clips: { move: { frames: 12, seconds: 0.8 }, stand: { frames: 1, seconds: 1, from: 'stand' }, graze: { frames: 1, seconds: 1, from: 'graze' } }, ...more });

/** id: options for creatureMesh. */
export const creatures = {
  cow: four({ neck: [-0.6, 1.1], poll: [-1.13, 1.41], pitch: 22 }, { fore: [-0.5, 0.78], hind: [0.55, 0.8], nod: 14 }, { tris: [7500, 1600] }),
  horse: four({ neck: [-0.55, 1.27], poll: [-1.13, 1.93], pitch: 18 }, null, { tris: [9000, 2200] }),
  sheep: four({ neck: [-0.55, 1.0], poll: [-0.86, 1.27], pitch: 25 }, { fore: [-0.42, 0.68], hind: [0.42, 0.7], nod: 30 }, { tris: [7000, 1400] }),
  pig: four({ neck: [-0.7, 0.74], poll: [-0.9, 0.86], pitch: 12 }, { fore: [-0.5, 0.5], hind: [0.6, 0.52], nod: 16 }, { tris: [6000, 1300] }),
  goat: four({ neck: [-0.48, 0.98], poll: [-0.84, 1.4], pitch: 28 }, { fore: [-0.4, 0.66], hind: [0.46, 0.68], nod: 20 }, { tris: [6000, 1300] }),
  dog: four({ neck: [-0.4, 1.02], poll: [-0.76, 1.42], pitch: 30 }, { fore: [-0.36, 0.7], hind: [0.46, 0.72], nod: 38 }, { tris: [6000, 1300], legs: { order: { LH: 0, RF: 0.02, RH: 0.5, LF: 0.52 }, down: 0.44 } }),
  cat: four({ neck: [-0.45, 0.93], poll: [-0.8, 1.14], pitch: 20 }, { fore: [-0.36, 0.66], hind: [0.5, 0.68], nod: 20 }, { tris: [5000, 1000] }),
  hen: bird(0.06, { neck: [-0.24, 0.72], poll: [-0.36, 1.0], pitch: 40 }, { tris: [7000, 900] }),
  rooster: bird(0.06, { neck: [-0.24, 0.72], poll: [-0.36, 1.05], pitch: 40 }, { tris: [7500, 900] }),
  chick: bird(0.05, { neck: [-0.12, 0.5], poll: [-0.24, 0.72], pitch: 25 }, { tris: [2200, 400] }),
  duck: bird(0.05, { neck: [-0.34, 0.6], poll: [-0.45, 0.88], pitch: 40 }, { tris: [6000, 900] }),
  rabbit: { clips: { move: { frames: 18, seconds: 1.7 } }, tris: [3000, 700] },
  owl: { clips: { move: { frames: 14, seconds: 5 } }, tris: [6000, 900] },
  bat: { clips: { move: { frames: 10, seconds: 0.6 } }, tris: [1600, 400] },
  butterfly: { clips: { move: { frames: 8, seconds: 0.6 } }, tris: [1500, 300] },
};

const leaf = (s) => (s.leaf ? 64 : 0), flame = (s) => (s.mat.flame ? 32 | 128 : 0);
/** id: [the drawing or a prop, options for modelMesh]. */
export const things = {
  tractor: ['drawing', { node: (s) => (s.part === 'wheels' ? (s.tag?.startsWith('tyre1.05') || centre(s)[0] > 0 ? 1 : 2) : 0), tris: [11000, 2200] }],
  house: ['drawing', { tris: [5000, 900], mark: (m) => (m.color === '#3f8fc4' ? 32 : 0) }], wagon: ['drawing', { tris: [4000, 700] }], pumpkin: ['drawing', { tris: [1500, 200] }], sunflower: ['drawing', { tris: [2200, 1100], flag: () => 64 }], tulip: ['drawing', { tris: [900, 150], flag: () => 64 }], bucket: ['drawing', { tris: [1500, 300] }], log: ['drawing', { tris: [2500, 400] }],
  barn: [() => props.barn(), { node: (s) => (s.part === 'vane' ? 1 : 0), flag: flame, tris: [60000, 5000], size: 420 }],
  windpump: [() => props.windpump(), { node: (s) => (s.part === 'wheel' ? 1 : 0), tris: [4000, 900] }],
  fence: [() => props.fence(), { tris: [400, 60] }], bale: [() => props.bale(), { tris: [2600, 420] }], stack: [() => props.stack(), { tris: [600, 200] }], coop: [() => props.coop(), { tris: [3000, 500] }], trough: [() => props.trough(), { tris: [400, 100] }],
  oak: [() => props.tree('broad'), { flag: leaf, tris: [11000, 2800] }], poplar: [() => props.tree('tall'), { flag: leaf, tris: [8000, 2200] }], fruit: [() => props.tree('fruit'), { flag: leaf, tris: [8500, 2200] }],
  farTree: [() => props.farTree(), { flag: leaf, tris: [700, 260] }], stone: [() => props.stone(), { tris: [220, 60] }], reeds: [() => props.reeds(), { flag: leaf, tris: [500, 200] }],
};
function centre(s) { const p = s.faces[0].p[0]; return p; }
