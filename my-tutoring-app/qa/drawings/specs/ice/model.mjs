/** Three cubes of ice. Centimetres times three. */
import { dice } from '../../kit/parts.mjs';
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { crystal, paint } from '../../kit/materials.mjs';

export const view = { from: [-2.0, 3.4, 8], to: [0, 0.78, 0], fov: 23, size: 900 };
const ice = crystal('#8fdcff');

export function build() {
  const m = new Model(), S = 0.5, cube = (x, y, z, ry, tag, over, tilt = 0) => m.move(at(x, y, z).multiply(turnY(ry)).multiply(at(0, 0, 0, tilt)), () => {
    m.box({ x: [-S, S], y: [0, 2 * S], z: [-S, S], r: 0.1, bevel: 0.09, mat: ice, tag, over });
    // Air caught in the ice, and a bright corner.
    const rnd = dice(tag.charCodeAt(0) * 7); for (let i = 0; i < 9; i++) m.paint({ p: circle(0.018 + 0.012 * ((i * 3) % 4), 12, -0.24 + rnd() * 0.5, 0.2 + rnd() * 0.5).map(q => [...q, S]), n: [0, 0, 1], mat: paint('#ffffff', 0.4), opacity: 0.55 });
    m.paint({ p: [[-0.34, 0.5, S], [-0.34, 0.84, S], [-0.12, 0.84, S]], n: [0, 0, 1], mat: { color: '#ffffff', glow: 0.8, gloss: 0 }, width: 0.045, opacity: 0.85 });
  });
  m.part('ice', () => { cube(-0.64, 0, 0, 18, 'a'); cube(0.62, 0, 0.1, -14, 'b', 'a'); cube(-0.02, 1.0, 0, 32, 'c', ['a', 'b']); });
  m.part('water', () => { for (const [x, z, a, b] of [[-0.2, 0.85, 0.5, 0.16], [0.75, 0.95, 0.22, 0.09]]) m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 1, 0], p: circle(1, 40).map(([u, v]) => [x + a * u * (1 + 0.1 * Math.sin(3 * Math.atan2(v, u))), 0.008, z + b * v]).reverse() }], mat: { color: '#1f6f9e', gloss: 0.9 }, noShadow: true }); });
  return m;
}
