/** The dump truck, to spin, with its far side finished like its near one. */
import { bothSides, built, skinsOfModel } from '../kit/spin.mjs';
import { build } from '../specs/dump-truck/model.mjs';

export const skins = () => bothSides(skinsOfModel(built(() => build())), 0.62);
