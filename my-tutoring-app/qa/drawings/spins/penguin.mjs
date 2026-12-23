/** The penguin, to spin and to stand small on another thing: drawn from fewer, larger triangles than the drawing. */
import { skinsOfCreature } from '../kit/spin.mjs';
import { creature } from '../specs/penguin/model.mjs';

export const skins = () => skinsOfCreature(creature, { cell: creature.cell * 2 });
export const spin = { smooth: 0.012, fine: 0.15 };
