/** A framed landscape. */
import { circle, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { Laid, facing, arc } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0.6, side: 1.1 }), ground = false;

export function build() {
  const m = new Laid(), gold = { color: '#c89228', metal: 0.7, gloss: 0.6 }, W = 1.85, H = 1.4, w = 1.42, h = 0.98, clipd = (l) => l.map(([x, y]) => [Math.max(-w, Math.min(w, x)), Math.max(-h, y)]);
  m.part('picture', () => { m.box({ x: [-w - 0.05, w + 0.05], y: [-h - 0.05, h + 0.05], z: [-0.1, -0.02], mat: paint('#6fb7e0', 0.1) }); const z = -0.02; m.marks([circle(0.26, 32, 0.8, 0.52)], z, { color: '#f4c63a', glow: 0.3, gloss: 0 }); m.marks([clipd([[-w, -0.3], [-0.95, 0.5], [-0.45, 0.02], [0.05, 0.42], [0.75, -0.35], [w, -0.05], [w, -h], [-w, -h]])], z, paint('#5b7f9e', 0.1)); m.marks([clipd([[-w, -0.05], ...arc(-0.6, -0.9, 1.1, 140, 30, 12, 0.85), [w, -0.75], [w, -h], [-w, -h]])], z, paint('#3f8f3c', 0.1)); m.marks([clipd([...arc(1.0, -1.2, 1.3, 170, 60, 14, 0.9), [w, -h], [-0.3, -h]])], z, paint('#62ab3f', 0.1)); m.marks([rect(-0.85, -0.42, -0.75, -0.08)], z, paint('#6b4527')); m.marks([circle(0.24, 24, -0.8, 0.08)], z, paint('#24692c', 0.1)); });
  m.part('frame', () => { m.ext({ pts: rect(-W, -H, W, H), holes: [rect(-w, -h, w, h).reverse()], from: -0.15, to: 0.18, bevel: 0.1, mat: gold }); m.ext({ pts: rect(-w - 0.08, -h - 0.08, w + 0.08, h + 0.08), holes: [rect(-w, -h, w, h).reverse()], from: 0.1, to: 0.13, bevel: 0.02, mat: paint('#7a4e14', 0.3) }); });
  return m;
}
