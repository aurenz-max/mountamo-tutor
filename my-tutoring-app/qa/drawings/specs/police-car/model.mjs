/** A police car: the family car in white and blue, with lamps on its roof. */
import { rect } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { beacon } from '../../kit/parts.mjs';

import { car, motion as drive, view } from '../car/model.mjs';

export { view };
export const build = (t = 0) => car(t, paint('#dfe5ec', 0.9), dress);
export const motion = { ...drive, build };

function dress(m) {
  const side = m.solids.find(s => s.tag === 'body');
  m.paint({ p: rect(-1.0, 0.42, 1.0, 0.72).map(p => [...p, 0.9]), n: [0, 0, 1], mat: paint('#1550b0', 0.7) }, side);
  m.part('lamps', () => {
    m.box({ x: [0.2, 0.44], y: [1.46, 1.52], z: [-0.52, 0.52], bevel: 0.01, mat: M.black, over: 'cabin' });
    beacon(m, 0.32, 1.52, -0.29, '#1d5bff', 0, { l: 0.24, h: 0.19, d: 0.44 }); beacon(m, 0.32, 1.52, 0.29, '#ff1f2e', 1, { l: 0.24, h: 0.19, d: 0.44 });
  });
}
