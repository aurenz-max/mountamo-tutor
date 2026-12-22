/** A golden five-pointed star with a ridge down each point. It turns and glints. */
import { Model, turnY } from '../../kit/solids.mjs';

export const view = { from: [-1.2, 1.2, 9], to: [0, 0, 0], fov: 17, size: 1000 }, ground = false;
const gold = { color: '#e8a512', metal: 0.55, gloss: 0.7 };

export function build(t = 0) {
  const m = new Model(), tip = (i) => { const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.5 : 1.2; return [r * Math.cos(a), r * Math.sin(a), 0]; };
  m.move(turnY(24 * Math.sin(2 * Math.PI * t)), () => m.part('star', () => {
    const faces = [];
    for (const z of [0.36, -0.36]) for (let i = 0; i < 10; i++) {
      const p = [tip(i), tip((i + 1) % 10), [0, 0, z]].map(q => m.point(q)); if (z < 0) p.reverse();
      const u = p[1].map((v, k) => v - p[0][k]), v = p[2].map((w, k) => w - p[0][k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n);
      faces.push({ kind: 'cap', p, holes: [], n: n.map(x => x / l) });
    }
    m.keep({ faces, mat: gold });
  }));
  return m;
}
export const motion = { seconds: 4, frames: 32, build, turn: 4 };
