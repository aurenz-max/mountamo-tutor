/** The robot, to spin. It faces the child, where vehicles and animals face left. */
import { built, skinsOfModel } from '../kit/spin.mjs';
import { build } from '../specs/robot/model.mjs';

export const skins = () => skinsOfModel(built(() => build()));
export const spin = { front: 0 };
