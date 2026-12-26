/** The tadpole some weeks later: the same body and tail, with its two back legs grown. */
import { build as tadpole, creature as young } from '../tadpole/model.mjs';

export const build = (t = 0) => tadpole(t, 0.55);
export const creature = { ...young, build };
