/** A wind chime. */
import { at, circle, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { tube } from '../../kit/shapes.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.9, side: 0.7 }), ground = false;

export function build() {
  const m = new Laid(), wood = paint('#a5622c', 0.4), cord = paint('#d5dbe3', 0.2), n = 6, L = [1.9, 2.2, 1.6, 2.4, 2.0, 1.75], at0 = (i) => { const a = (i / n) * 2 * Math.PI + 0.35; return [0.78 * Math.cos(a), 0.78 * Math.sin(a)]; };
  m.part('ring', () => { tube(m, circle(0.14, 24, 0, 2.35).map(p => [...p, 0]), 0.03, M.chrome, { n: 10, loop: true }); for (const s of [-1, 0, 1]) m.hose({ pts: [[0, 2.22, 0], [s * 0.75, 1.3, s ? 0.2 : -0.5]], r: 0.015, mat: cord }); });
  const tubeAt = (i) => { const [x, z] = at0(i), y = 0.95; m.hose({ pts: [[x, 1.2, z], [x, y, z]], r: 0.014, mat: cord, noShadow: true }); m.rod([x, y, z], [x, y - L[i], z], 0.11, { color: '#b9c6d6', metal: 0.9, gloss: 0.8 }, { n: 20, bevel: 0.02 }); };
  m.part('tubes', () => { for (let i = 0; i < n; i++) if (at0(i)[1] <= 0) tubeAt(i); });
  m.part('clapper', () => { m.hose({ pts: [[0, 1.2, 0], [0, -1.65, 0]], r: 0.016, mat: cord }); m.move(at(0, -0.25, 0), () => m.lathe({ line: [[0.36, -0.07], [0.38, 0], [0.36, 0.07], [0.001, 0.07]], n: 36, mat: wood })); });
  m.part('tubes', () => { for (let i = 0; i < n; i++) if (at0(i)[1] > 0) tubeAt(i); });
  m.part('sail', () => m.ext({ pts: round([[0, -1.55], [0.32, -1.95], [0, -2.5], [-0.32, -1.95]], 0.08), from: -0.03, to: 0.03, bevel: 0.015, mat: wood }));
  m.part('top', () => m.lathe({ line: [[0.98, 1.16], [1.02, 1.2], [1.02, 1.3], [0.98, 1.34], [0.001, 1.34]], n: 56, mat: wood }));
  return m;
}
