/** A brown hen's egg that rocks on its round end. Half decimetres. */
import { Model, at } from '../../kit/solids.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.4, 6.4], to: [0, 0.72, 0], fov: 18, size: 1000 };
const shell = linear('#b97c4e'), pale = linear('#cf9a6c'), spot = linear('#6f3f20');
const dots = Array.from({ length: 60 }, (_, i) => { const y = 1 - (2 * (i + 0.5)) / 60, r = Math.sqrt(1 - y * y), a = i * 2.39996 + Math.sin(i * 7) * 0.4; return [r * Math.cos(a), y, r * Math.sin(a), 0.012 + 0.02 * Math.abs(Math.sin(i * 5.3))]; });

export function build(t = 0) {
  const m = new Model(), tilt = 7.5 * Math.sin(2 * Math.PI * t), R = 0.56, w = (tilt * Math.PI) / 180;
  /** A place on the egg as it stands upright, so the freckles rock with the shell. */
  const upright = ([x, y, z]) => { const a = x + w * R, b = y - 0.56; return [a * Math.cos(w) + b * Math.sin(w), b * Math.cos(w) - a * Math.sin(w) + 0.56, z]; };
  // An egg is 5.7 cm by 4.4 cm, and widest a little below its middle. It rolls on its round end, so it moves sideways too.
  m.move(at((-tilt * Math.PI * R) / 180, 0.56, 0, tilt).multiply(at(0, -0.56, 0)), () => {
    const rings = Array.from({ length: 45 }, (_, i) => { const v = (i / 44) * Math.PI, y = 0.735 - 0.735 * Math.cos(v), r = 0.565 * Math.sin(v) * (1 + 0.16 * Math.cos(v)); return Array.from({ length: 72 }, (_, j) => { const a = (j / 72) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), y, Math.max(1e-4, r) * Math.sin(a)]; }); });
    m.part('egg', () => mesh(m, rings, { mat: { color: '#b97c4e', gloss: 0.42, skin: (q0) => {
      const p = upright(q0), u = [p[0] / 0.56, (p[1] - 0.72) / 0.74, p[2] / 0.56], d = Math.min(...dots.map(q => Math.hypot(u[0] - q[0], u[1] - q[1], u[2] - q[2]) - q[3]));
      return mix(mix(shell, pale, 0.4 + 0.4 * u[1]), spot, d < 0.015 ? 0.5 : 0);
    } } }));
  });
  return m;
}
export const motion = { seconds: 2.4, frames: 24, build, turn: 20, slip: 9 };
export { views } from './views.mjs';
