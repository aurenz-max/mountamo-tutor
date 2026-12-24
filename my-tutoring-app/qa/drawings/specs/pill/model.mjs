/** A capsule. */
import { at } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 1.2, side: 1 }), ground = false;

export function build() {
  const m = new Laid(), R = 0.62, end = Array.from({ length: 13 }, (_, i) => { const a = (i / 12) * (Math.PI / 2); return [Math.max(0.001, R * Math.cos(a)), 1.05 + R * Math.sin(a)]; });
  m.move(at(0, 0, 0, -48), () => {
    m.part('white-half', () => m.move(at(0, 0, 0, 180), () => m.lathe({ line: [[R * 0.97, 0], ...end.map(([r, y]) => [r * 0.97, y])], n: 64, mat: paint('#e8ebee', 0.7) })));
    m.part('red-half', () => m.lathe({ line: [[R - 0.03, -0.12], [R, -0.08], ...end], n: 64, mat: paint('#c81f2b', 0.75) }));
  });
  return m;
}
