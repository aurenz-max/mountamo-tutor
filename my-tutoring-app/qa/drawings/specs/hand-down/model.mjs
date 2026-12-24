/** A hand pointing down, its palm side to the child. */

import { creature as up, pointing } from '../hand-up/model.mjs';

export const build = () => pointing(([x, y, z]) => [-x, 1 - y, z]);
export { mats, paint } from '../hand-up/model.mjs';
export const creature = { ...up, build };
