/** Striped underpants. */
import { rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, facing, arc, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 0.9 }), ground = false;

export function build() {
  const m = new Laid(), W = 1.7, leg = (s) => smooth([[s * 1.72, -0.05], [s * 1.2, -0.22], [s * 0.72, -0.62], [s * 0.45, -1.2]], 14), o = [[-W + 0.08, 0.95], [W - 0.08, 0.95], ...leg(1), ...leg(-1).reverse()], blue = paint('#2a78c8', 0.2);
  m.part('inside', () => m.ext({ pts: ellipse(0, 0.95, W - 0.12, 0.17, 44), from: -0.3, to: -0.2, mat: paint('#6d7b8e', 0.05) }));
  m.part('pants', () => { m.ext({ pts: o, from: -0.18, to: 0.18, bevel: 0.05, mat: paint('#e4e8ee', 0.12), crease: 40 }); for (let i = 0; i < 6; i++) { const y = 0.42 - i * 0.24; const w = y > -0.05 ? 1.6 : y > -0.25 ? 1.06 : y > -0.65 ? 0.66 : 0.44; if (y > -1.05) m.marks([rect(-w, y - 0.055, w, y + 0.055)], 0.18, blue); } });
  m.part('band', () => m.ext({ pts: [[-W + 0.04, 0.66], [W - 0.04, 0.66], [W - 0.08, 0.98], ...arc(0, 0.98, W - 0.08, 0, -180, 18, 0.1)], from: 0.17, to: 0.24, bevel: 0.03, mat: blue }));
  m.part('hems', () => { for (const s of [-1, 1]) m.hose({ pts: leg(s).map(p => [...p, 0.15]), r: 0.055, mat: blue, noShadow: true }); });
  return m;
}
