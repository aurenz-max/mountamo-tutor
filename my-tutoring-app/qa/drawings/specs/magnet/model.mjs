/** A horseshoe magnet picking up paper clips. Centimetres divided by two. */
import { Model, at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-1.8, 1.5, 8.8], to: [0, -0.1, 0], fov: 23, size: 850 }, ground = false;
const red = paint('#bf141e', 0.65), steel = paint('#a9b4c0', 0.8), clip = paint('#b4bec9', 0.85);

export function build() {
  const m = new Model(), D = 0.24, R1 = 1.02, R0 = 0.52, half = (r, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI; return [r * Math.cos(a), 0.5 + r * Math.sin(a)]; });
  m.part('magnet', () => { m.ext({ pts: [[R0, -0.35], [R1, -0.35], ...half(R1), [-R1, -0.35], [-R0, -0.35], ...half(R0).reverse()], from: -D, to: D, bevel: 0.05, mat: red, tag: 'bend' }); for (const s of [-1, 1]) m.box({ x: [s > 0 ? R0 : -R1, s > 0 ? R1 : -R0], y: [-0.82, -0.35], z: [-D, D], bevel: 0.04, mat: steel, over: 'bend', tag: 'pole' }); });
  // A paper clip is one wire bent three times.
  const wire = (x, y, turn, z, tag, over) => m.move(at(x, y, z, turn), () => { const arc = (cx, cy, r, a0, a1) => Array.from({ length: 11 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / 10); return [cx + r * Math.cos(a), cy + r * Math.sin(a), 0]; }); const p = [[-0.09, -0.16, 0], ...arc(0, 0.2, 0.09, 180, 0), ...arc(-0.03, -0.32, 0.12, 0, -180), ...arc(-0.015, 0.3, 0.135, 180, 0), [0.12, -0.2, 0]]; m.hose({ pts: p, r: 0.024, mat: clip, tag, over }); });
  m.part('clips', () => { wire(-0.82, -1.16, -8, 0.1, 'c1', ['pole']); wire(-0.64, -1.14, 14, 0.2, 'c2', ['pole', 'c1']); wire(-0.7, -1.74, -14, 0.14, 'c3', ['pole', 'c1', 'c2']); wire(0.7, -1.16, 8, 0.12, 'c4', ['pole']); wire(0.88, -1.13, -16, 0.2, 'c5', ['pole', 'c4']); wire(0.78, -1.72, 20, 0.16, 'c6', ['pole', 'c4', 'c5']); });
  return m;
}
