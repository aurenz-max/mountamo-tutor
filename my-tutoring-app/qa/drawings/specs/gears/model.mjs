/** Two gears in mesh, with 20 and 12 teeth of the same size, turning as real ones do. One unit is about a hand. */
import { at, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';

export const view = { from: [-2.4, 2.2, 9.6], to: [0.05, 0, 0], fov: 22, size: 950 }, ground = false;
const brass = { color: '#c99a34', metal: 0.7, gloss: 0.6 }, steel = { color: '#8fa2ba', metal: 0.7, gloss: 0.6 }, dark = paint('#2b3445', 0.4), PITCH = 0.052;
/** A gear's outline: a tooth and a gap share each turn of the pitch. */
const outline = (n, turn) => { const r = n * PITCH, p = []; for (let i = 0; i < n; i++) for (const [u, q] of [[-0.29, r - 0.075], [-0.2, r], [-0.1, r + 0.06], [0.1, r + 0.06], [0.2, r], [0.29, r - 0.075]]) { const a = ((i + u) / n) * 2 * Math.PI + turn; p.push([q * Math.cos(a), q * Math.sin(a)]); } return p; };

export function build(t = 0) {
  const m = new Model(), step = 2 * Math.PI * t, gear = (n, x, y, turn, mat, tag, holes) => m.move(at(x, y, 0), () => {
    const r = n * PITCH, cut = Array.from({ length: holes }, (_, i) => { const a = (i / holes) * 2 * Math.PI + turn; return circle(r * 0.2, 28, r * 0.52 * Math.cos(a), r * 0.52 * Math.sin(a)); });
    m.part(tag, () => m.ext({ pts: outline(n, turn), holes: cut, from: -0.13, to: 0.13, bevel: 0.022, mat, tag }));
    m.part('axles', () => { m.ext({ pts: circle(r * 0.22, 40), from: 0.13, to: 0.2, bevel: 0.02, mat, over: tag, tag: `${tag}h` }); m.ext({ pts: circle(r * 0.12, 32), from: 0.2, to: 0.34, bevel: 0.015, mat: dark, over: [tag, `${tag}h`] }); });
  });
  // One loop is one tooth of the big gear for each of its five holes, so it ends as it began.
  gear(20, -0.62, -0.12, step / 5, brass, 'big', 5);
  gear(12, -0.62 + 32 * PITCH * Math.cos(0.3), -0.12 + 32 * PITCH * Math.sin(0.3), Math.PI / 12 + 0.3 + (0.3 * 20) / 12 - (step / 5) * (20 / 12), steel, 'small', 3);
  return m;
}
export const motion = { seconds: 6, frames: 24, build };

export const views = {
  topics: ['gear', 'gears', 'cog', 'cogs', 'gear wheel', 'gear wheels'],
  whole: { says: 'Turn one gear, and the other one turns too.' },
  parts: {
    says: 'The teeth push each other round. The small gear turns faster than the big one.',
    shows: [
      { name: 'Big gear', hue: 'amber', of: ['big'], tells: 'It turns slowly and pushes hard.', at: [-0.88, -0.8, 0.09] },
      { name: 'Small gear', hue: 'cyan', of: ['small'], tells: 'It turns the other way, and faster.', at: [0.82, 0.65, -0.1] },
      { name: 'Axles', hue: 'pink', of: ['axles'], tells: 'They are the rods the gears turn on.', at: [-0.6, -0.14, 0.08] },
    ],
  },
};
