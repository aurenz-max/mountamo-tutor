/** A tap on its pipe, dripping. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1, side: 1 }), ground = false;

/** One drop grows under the tap, lets go, falls faster and faster, and is gone. `t` = 0 is just after it lets go. */
const LET = 0.85, G = 12.9;
const drip = (t) => {
  if (t > 0.3 && t < LET) { const k = 0.02 + 0.98 * Math.min(1, (t - 0.3) / (LET - 0.34)) ** 0.7; return [-0.75 - 0.58 * k, k]; }
  const y = -1.33 - G * (t >= LET ? t - LET : t + 1 - LET) ** 2;
  return [Math.max(-2.95, y), Math.max(0.02, Math.min(1, (y + 2.95) / 0.5))];
};

export function build(t) {
  const m = new Laid(), st = { color: '#a9b6c6', metal: 0.8, gloss: 0.8 }, blue = paint('#1f6fd0', 0.6), water = { color: '#2a94e6', gloss: 0.9, glow: 0.15 };
  const drop = () => { const [y, k] = t ? drip(t) : [-1.62, 1]; m.part('water', () => m.move(at(-1.25, y, 0), () => m.lathe({ line: smooth([[0.001, -0.32], [0.21, -0.22], [0.26, -0.03], [0.14, 0.26], [0.001, 0.58]], 24).map(([r, q]) => [r * k, q * k]), n: 32, mat: water }))); };
  if (t !== undefined) drop(); // it hangs behind the tap's lip
  m.part('pipe', () => { m.rod([1.95, 0.35, 0], [1.72, 0.35, 0], 0.62, st, { n: 44, bevel: 0.05 }); tube(m, smooth([[1.75, 0.35, 0], [0.6, 0.35, 0], [-0.5, 0.35, 0], [-1.05, 0.2, 0], [-1.25, -0.3, 0], [-1.25, -0.6, 0]], 50), 0.32, st, { n: 32 }); m.move(at(-1.25, -0.8, 0), () => m.lathe({ line: [[0.32, 0], [0.4, 0.04], [0.4, 0.26], [0.34, 0.3]], n: 40, mat: st })); });
  m.part('handle', () => { m.move(at(0.3, 0.55, 0), () => m.lathe({ line: [[0.34, 0], [0.34, 0.2], [0.18, 0.3], [0.14, 0.75], [0.001, 0.75]], n: 36, mat: st })); tube(m, [[-0.45, 1.32, 0], [0.3, 1.34, 0], [1.05, 1.32, 0]], 0.14, blue, { n: 22 }); m.ball({ at: [0.3, 1.36, 0], r: 0.24, mat: blue }); });
  if (t === undefined) drop();
  return m;
}
export const motion = { seconds: 2.4, frames: 40, build };
