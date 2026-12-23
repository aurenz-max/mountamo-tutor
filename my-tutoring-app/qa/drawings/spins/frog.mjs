/** The frog, to spin and to stand small on another thing: drawn from fewer, larger triangles than the drawing. */
import { skinsOfCreature } from '../kit/spin.mjs';
import { creature } from '../specs/frog/model.mjs';

export const skins = () => skinsOfCreature(creature, { cell: creature.cell * 4.4 });
export const spin = { smooth: 0.018, fine: 0.4 };
