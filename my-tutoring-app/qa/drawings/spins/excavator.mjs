/**
 * The excavator, to spin. The same model as the drawing, without what costs a slow tablet more than it shows: narrow bevels,
 * tiny pieces, the loose lumps on its load, and the teeth of the wheels inside its tracks, which also has fewer, wider shoes.
 */
import { built, skinsOfModel } from '../kit/spin.mjs';
import { vertsOf } from '../kit/solids.mjs';
import { build } from '../specs/excavator/model.mjs';

const wide = (s) => { const v = vertsOf(s); return Math.max(...[0, 1, 2].map(i => Math.max(...v.map(p => p[i])) - Math.min(...v.map(p => p[i])))); };
const toothed = (s) => s.part === 'undercarriage' && s.faces?.length > 40;
export const skins = () => skinsOfModel(built(() => build({ shoes: 20 }), 0.02), { leave: (s) => toothed(s) || wide(s) < (s.part === 'load' ? 0.6 : 0.2), crease: (s) => (s.part === 'load' ? 100 : 34) });
/** Where a small animal can stand: on the cab, and on the ground on each side of the machine. */
export const spin = { slots: {
  top: { at: [-0.4, 2.99, 0.92], size: 1.4, turn: 20 }, near: { at: [0.1, 0, 2.75], size: 2, turn: 10 }, far: { at: [-0.55, 0, -2.65], size: 1.9, turn: 200 }, 'far-end': { at: [1.75, 0, -2.65], size: 1.9, turn: 160 },
  back: { at: [4.1, 0, 0], size: 2, turn: 250 }, front: { at: [-3.1, 0, 0.1], size: 1.6, turn: 60 },
} };
