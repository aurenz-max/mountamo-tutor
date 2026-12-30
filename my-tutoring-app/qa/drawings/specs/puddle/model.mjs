/** A puddle in the ground, with rain drops and the rings they make. Metres times five. */
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';
import { at } from '../../kit/solids.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-1.2, 5.2, 8.6], to: [0, 0.42, 0], fov: 25, size: 950 };
const mud = paint('#7d6a55', 0.05), wet = paint('#4a3f36', 0.35), water = { color: '#3b8fd0', gloss: 1 }, ring = paint('#cfeafa', 0.3), sky = paint('#8cc8ef', 0.6);
const DROPS = [[-0.75, 0.25, 0], [0.7, 0.5, 0.4], [0.25, -0.5, 0.7]];

export function build(t) {
  const m = new Laid(), edge = (k, h = 1) => smooth([[2.1, 0.1], [1.75, 0.85], [0.95, 0.98], [0.1, 1.3], [-0.9, 1.12], [-1.75, 0.95], [-2.15, 0.2], [-1.7, -0.55], [-0.95, -0.72], [-0.2, -1.12], [0.8, -0.98], [1.5, -0.7]], 84, true).map(([x, z]) => [x * k, -z * k * h]);
  m.part('ground', () => { m.ext({ pts: edge(1.17), axis: 'y', from: -0.12, to: 0, bevel: 0.05, mat: mud, crease: 60 }); });
  m.part('water', () => { m.ext({ pts: edge(1.03), axis: 'y', from: 0, to: 0.02, mat: wet, crease: 60 }); m.ext({ pts: edge(0.97), axis: 'y', from: 0.02, to: 0.05, bevel: 0.015, mat: water, crease: 60 }); for (const [x, z, l] of [[-1.35, 0.05, 0.38], [1.2, -0.25, 0.32], [-0.35, 0.92, 0.4]]) m.paint({ p: Array.from({ length: 9 }, (_, i) => [x + (i / 8 - 0.5) * 2 * l, 0.05, z + 0.07 * Math.sin((i / 8) * Math.PI)]), n: [0, 1, 0], mat: sky, width: 0.07, curve: true, opacity: 0.8 }); });
  m.part('rings', () => { for (const [x, z, late] of DROPS) { const u = t === undefined ? 0.45 : (t + late) % 1; for (const k of [0.25, 0.62]) { const r = k * (0.35 + 0.75 * u); m.hose({ pts: Array.from({ length: 33 }, (_, i) => [x + r * Math.cos((i / 32) * 6.2832), 0.07, z + r * 0.92 * Math.sin((i / 32) * 6.2832)]), r: Math.max(0.006, 0.03 * (1 - u)), mat: ring, noShadow: true }); } } });
  m.part('drops', () => { for (const [x, z, late] of DROPS) { const u = t === undefined ? 0.45 : (t + late) % 1, y = 0.1 + (1 - u) * 2.3, k = Math.min(1, u * 8 + 0.02); m.move(at(x, y, z), () => turned(m, smooth([[0.001, 0], [0.11, 0.05], [0.14, 0.16], [0.08, 0.32], [0.001, 0.5]], 14).map(([r, h]) => [r * k, h * k]), { n: 24, mat: { color: '#5fb4ee', gloss: 0.95 }, noShadow: true })); } });
  return m;
}
export const motion = { seconds: 1.8, frames: 30, build };
