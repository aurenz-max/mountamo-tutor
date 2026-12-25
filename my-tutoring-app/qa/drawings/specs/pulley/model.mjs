/** A single fixed pulley on a beam, with a crate on one side of the rope. Decimetres divided by two. */
import { at, circle, turnY, turnX, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { through } from '../../kit/parts.mjs';
import { tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.9, 1.5, 9.6], to: [0, 0.1, 0], fov: 24, size: 850 }, ground = false;
const wood = paint('#a8713a', 0.2), dark = paint('#8a5a2c', 0.2), steel = { color: '#9aa5b2', metal: 1, gloss: 0.65 }, red = paint('#b8141f', 0.5), rope = paint('#d8bd86', 0.05), R = 0.44, Y = 0.95;

/** `t`: the rope is pulled down on the left, so the wheel turns and the crate goes up. Then it is let down again. */
export function build(t) {
  const up = through(t ?? 0, [[0.06, 0], [0.42, 0.8], [0.58, 0.8], [0.94, 0]]), D = Math.hypot(0.12, 0.6);
  const m = new Model(), o = ['beam'];
  m.part('beam', () => m.box({ x: [-1.25, 1.25], y: [1.62, 1.9], z: [-0.16, 0.16], bevel: 0.025, mat: wood, tag: 'beam' }));
  m.part('holder', () => { m.box({ x: [-0.1, 0.1], y: [Y - 0.1, 1.62], z: [-0.2, -0.14], bevel: 0.01, mat: steel, over: o, tag: 'strap' }); m.box({ x: [-0.1, 0.1], y: [1.52, 1.62], z: [-0.2, 0.2], bevel: 0.01, mat: steel, over: ['strap', 'beam'], tag: 'top' }); });
  m.part('wheel', () => m.move(at(0, Y, 0).multiply(turnX(90)), () => turned(m, [[0.001, -0.1], [R + 0.07, -0.1], [R + 0.07, -0.075], [R - 0.03, -0.025], [R - 0.03, 0.025], [R + 0.07, 0.075], [R + 0.07, 0.1], [R - 0.05, 0.1], [R - 0.07, 0.08], [0.001, 0.08]], { n: 72, mat: red, over: ['beam', 'strap'], tag: 'wheel' })));
  m.part('rope', () => { const arc = Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * Math.PI; return [R * Math.cos(a), Y + R * Math.sin(a), 0]; }); tube(m, [[R, -0.92 + up, 0], [R, -0.2 + up * 0.6, 0], [R, 0.6, 0], ...arc, [-R - 0.1, 0.4, 0], [-R - 0.3, -0.5, 0], [-R - 0.42 - (0.12 / D) * up, -1.1 - (0.6 / D) * up, 0]], 0.04, rope, { n: 14, over: ['beam', 'strap'], tag: 'rope' }); });
  // Dark spots on the wheel show that it turns.
  if (t !== undefined) m.part('wheel', () => m.move(at(0, Y, 0, ((up / R) * 180) / Math.PI), () => { for (let i = 0; i < 5; i++) { const a = (i * 72 * Math.PI) / 180; m.ext({ pts: circle(0.055, 20, 0.24 * Math.cos(a), 0.24 * Math.sin(a)), from: 0.081, to: 0.084, mat: paint('#5c0a12', 0.3), over: ['wheel', 'rope', 'beam'], tag: 'spot', noShadow: true }); } }));
  m.solids.find(s => s.tag === 'wheel').over = ['beam', 'strap', 'rope'];
  m.part('holder', () => m.box({ x: [-0.1, 0.1], y: [Y - 0.1, 1.56], z: [0.14, 0.2], bevel: 0.01, mat: steel, over: ['wheel', 'beam', 'rope', 'top', 'spot'], tag: 'front' }));
  m.part('axle', () => m.move(at(0, Y, 0.2).multiply(turnX(90)), () => turned(m, [[0.09, 0], [0.09, 0.03], [0.06, 0.05], [0.001, 0.05]], { n: 32, mat: steel, over: ['front', 'wheel'], tag: 'axle' })));
  m.part('crate', () => m.move(at(R, -1.38 + up, 0).multiply(turnY(14)), () => { const f = (over, tag, b) => m.box({ ...b, bevel: 0.012, mat: dark, over, tag }); m.box({ x: [-0.4, 0.4], y: [-0.36, 0.36], z: [-0.36, 0.36], mat: wood, tag: 'crate' }); for (const y of [-0.36, 0.26]) f('crate', 'slat', { x: [-0.42, 0.42], y: [y, y + 0.1], z: [0.36, 0.39] }); for (const x of [-0.42, 0.32]) f(['crate', 'slat'], 'post', { x: [x, x + 0.1], y: [-0.36, 0.36], z: [0.36, 0.4] }); for (const z of [-0.36, 0.26]) f('crate', 'slat', { x: [-0.43, -0.4], y: [-0.36, 0.36], z: [z, z + 0.1] }); }));
  m.part('ropes', () => m.move(at(0, up, 0), () => { for (const [x, z] of [[-0.3, 0.26], [0.36, 0.2], [0.26, -0.3], [-0.36, -0.2]]) m.hose({ pts: [[R, -0.72, 0], [R + x, -1.02, z]], r: 0.022, mat: rope, over: ['crate', 'slat', 'post'] }); m.ball({ at: [R, -0.72, 0], r: 0.075, mat: rope, over: ['crate', 'rope'] }); }));
  return m;
}
export const motion = { seconds: 6, frames: 40, build };

export const views = {
  topics: ['pulley', 'pulleys'],
  whole: { says: 'A pulley helps you lift heavy things.' },
  parts: {
    says: 'Pull the rope down, and the crate goes up. Pulling down is easier than lifting up.',
    shows: [
      { name: 'Beam', hue: 'purple', of: ['beam'], tells: 'It holds everything up.', at: [0.55, 1.76, 0.11] },
      { name: 'Wheel', hue: 'pink', of: ['wheel'], tells: 'It turns so the rope slides easily.', at: [-0.3, 0.88, -0.03] },
      { name: 'Rope', hue: 'cyan', of: ['rope', 'ropes'], tells: 'It goes over the wheel.', at: [0.44, 0.1, 0.03] },
      { name: 'Holder', hue: 'blue', of: ['holder', 'axle'], tells: 'It lets the wheel spin in one place.', at: [0.01, 0.95, 0.1] },
      { name: 'Crate', hue: 'amber', of: ['crate'], tells: 'It is the heavy thing to lift.', at: [0.49, -1.33, 0.25] },
    ],
  },
};
