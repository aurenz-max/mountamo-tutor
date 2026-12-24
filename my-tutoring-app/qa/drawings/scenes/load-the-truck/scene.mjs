/** Load the truck: the child holds a button and the excavator digs; each scoop lands in the truck. Two layers share one camera. */
import { Model, at } from '../../kit/solids.mjs';
import { EARTH, dice, lump, through } from '../../kit/parts.mjs';
import { build as excavator, dug } from '../../specs/excavator/model.mjs';
import { build as truck } from '../../specs/dump-truck/model.mjs';

export const view = { from: [-16.5, 7.2, 23], to: [-5.9, 2.2, 0], fov: 36, size: 1200 };
export const night = true;
const TRUCK = -11.1;
const pose = (t) => ({
  boom: through(t, [[0, 42], [0.14, 28], [0.32, 22], [0.5, 47], [0.64, 37], [0.78, 37], [0.98, 42]]),
  stick: through(t, [[0, -70], [0.14, -72], [0.32, -92], [0.5, -58], [0.64, -10], [0.78, -10], [0.98, -70]]),
  bucket: through(t, [[0, -112], [0.14, -80], [0.32, -165], [0.64, -163], [0.73, -24], [0.79, -24], [0.98, -112]]),
});
/** When in the dig a scoop has landed. */
export const LANDED = 0.79;

export const layers = {
  truck: { motion: { seconds: 2, frames: 2, build: rolling } },
  excavator: { motion: { seconds: 7, frames: 45, turn: 20, build: (t) => { const m = excavator({ ...pose(t), load: false }); dug(m, t, { pose, heapX: -5.85, heapR: 1.0, from: 0.26, tip: 0.675, fall: 0.06, land: [-8.9, 2.3], spread: 0.9 }); return m; } } },
};

/** The truck, and the earth of each scoop as its own part, `scoop-1` to `scoop-5`, for the page to show. */
function rolling(t) {
  const m = new Model(), rnd = dice(17);
  m.move(at(TRUCK, 0), () => {
    truck({ tip: 0, roll: { t, loop: 8 }, m });
    // Each scoop is a heap of its own along the box, so the child can count them.
    [1.95, 2.8, 1.1, 3.6, 0.25].forEach((x, k) => m.part(`scoop-${k + 1}`, () => {
      m.ext({ pts: [[-0.3, 1.35], [0.3, 1.35], [0.14, 2.55], [-0.14, 2.55]].map(p => [p[0] + x, p[1]]), from: -0.85, to: 0.85, bevel: 0.2, mat: EARTH[2], loose: true, noShadow: true, tag: `core${k}` });
      for (let i = 0; i < 26; i++) { const u = rnd() * 2 - 1, v = rnd() * 2 - 1, r = 0.11 + rnd() * 0.09; lump(m, [x + u * 0.19, 2.8 - 0.42 * u * u - 0.4 * v * v, v * 0.85], r, i + k, EARTH, 0, { loose: true, noShadow: true, over: `core${k}` }); }
    }));
  });
  return m;
}
