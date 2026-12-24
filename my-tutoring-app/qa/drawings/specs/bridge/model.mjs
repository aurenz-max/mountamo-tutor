/** A suspension bridge. Metres divided by forty. */
import { rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid } from '../../kit/laid.mjs';

export const view = { from: [-3.4, 3.4, 13], to: [0, 1.25, 0], fov: 25, size: 1050 };

export function build() {
  const m = new Laid(), red = paint('#c4402a', 0.35), dk = paint('#93291a', 0.3), X = 1.55, L = 3.1, top = 2.9, deck = 1.05, sea = paint('#1c6ea8', 0.8);
  const cable = (x) => { const a = Math.abs(x); return a <= X ? 1.3 + (top - 1.3) * (a / X) ** 2 : top - (top - deck - 0.12) * ((a - X) / (L - X)) ** 0.85; };
  m.part('water', () => { m.ext({ pts: round(rect(-L, -1.1, L, 1.1), 0.25), axis: 'y', from: 0, to: 0.14, bevel: 0.04, mat: sea }); for (const [x, z, l] of [[-2.3, 0.75, 0.5], [-0.7, 0.9, 0.6], [0.5, 0.7, 0.5], [2.1, 0.85, 0.5], [0.0, 0.1, 0.4], [-2.4, 0.1, 0.4], [2.2, 0.15, 0.4]]) m.paint({ p: Array.from({ length: 13 }, (_, i) => [x + (l * i) / 12 - l / 2, 0.14, z + 0.035 * Math.sin(i * 1.05)]), n: [0, 1, 0], mat: paint('#9fd6f0', 0.4), width: 0.03 }); });
  const side = (z) => { for (const s of [-1, 1]) m.box({ x: [s * X - 0.12, s * X + 0.12], y: [0.1, top + 0.06], z: [z - 0.09, z + 0.09], bevel: 0.025, mat: red }); };
  const wires = (z) => { tube(m, Array.from({ length: 61 }, (_, i) => { const x = -L + (2 * L * i) / 60; return [x, cable(x), z]; }), 0.035, red, { n: 10 }); for (let i = 1; i < 26; i++) { const x = -L + (2 * L * i) / 26; if (Math.abs(Math.abs(x) - X) < 0.13) continue; m.hose({ pts: [[x, cable(x), z], [x, deck + 0.1, z]], r: 0.013, mat: red, noShadow: true }); } };
  m.part('piers', () => { for (const s of [-1, 1]) m.box({ x: [s * X - 0.28, s * X + 0.28], y: [0.1, 0.36], z: [-0.62, 0.62], bevel: 0.04, mat: paint('#9aa3ae', 0.1) }); });
  m.part('towers', () => { side(-0.42); for (const s of [-1, 1]) for (const y of [1.6, 2.2, 2.78]) m.box({ x: [s * X - 0.08, s * X + 0.08], y: [y, y + 0.14], z: [-0.42, 0.42], mat: dk }); });
  m.part('cables', () => wires(-0.42));
  m.part('road', () => { m.box({ x: [-L, L], y: [deck - 0.12, deck + 0.05], z: [-0.4, 0.4], bevel: 0.02, mat: dk }); m.paint({ p: [[-L, deck + 0.05, -0.36], [L, deck + 0.05, -0.36], [L, deck + 0.05, 0.36], [-L, deck + 0.05, 0.36]].reverse(), n: [0, 1, 0], mat: paint('#4a525e', 0.1) }); m.box({ x: [-0.75, -0.35], y: [deck + 0.07, deck + 0.24], z: [0.05, 0.25], bevel: 0.03, mat: paint('#f0c030', 0.6) }); m.box({ x: [0.65, 1.05], y: [deck + 0.07, deck + 0.24], z: [0.05, 0.25], bevel: 0.03, mat: paint('#2a72c8', 0.6) }); });
  m.part('towers', () => side(0.42));
  m.part('cables', () => wires(0.42));
  return m;
}
