/** A playground slide. Metres. */
import { Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, smooth } from '../../kit/shapes.mjs';

export const view = { from: [2.6, 4.4, 8], to: [0.1, 0.98, 0], fov: 24, size: 850 };
const red = paint('#c8161f', 0.6), blue = paint('#1763b8', 0.5), yellow = paint('#dca407', 0.5);

export function build() {
  const m = new Model(), W = 0.3, H = 1.6;
  const line = smooth([[-0.78, H], [-0.5, H - 0.02], [-0.2, H - 0.22], [0.6, 0.72], [1.1, 0.34], [1.45, 0.24], [1.75, 0.24]], 40);
  m.part('steps', () => { const foot = -1.45, on = (y) => foot + ((-0.82 - foot) * y) / H; for (const s of [-1, 1]) m.hose({ pts: [[on(0), 0, s * W], [on(H), H, s * W], [on(H) + 0.03, H + 0.42, s * W], [-0.62, H + 0.5, s * W], [-0.42, H + 0.26, s * W], [-0.4, H, s * W]], r: 0.036, mat: blue, tag: s < 0 ? 'farrail' : 'rail', over: s < 0 ? [] : ['slide', 'step', 'farrail', 'side'] }); for (let i = 1; i < 6; i++) { const y = i * 0.27, x = on(y); m.box({ x: [x - 0.08, x + 0.1], y: [y - 0.025, y + 0.025], z: [-W, W], bevel: 0.01, mat: yellow, tag: 'step', over: 'farrail' }); } });
  m.part('posts', () => { for (const s of [-1, 1]) { m.rod([-0.42, 0, s * W * 0.9], [-0.42, H - 0.06, s * W * 0.9], 0.036, blue, { tag: 'post' }); m.rod([1.2, 0, s * W * 0.8], [1.2, 0.3, s * W * 0.8], 0.032, blue, { tag: 'post' }); } });
  // The chute is a bed with a raised edge on each side.
  m.part('slide', () => {
    const edge = (s, o) => mesh(m, line.map(([x, y]) => [[x, y - 0.05, s * W], [x + 0.03, y + 0.13, s * (W + 0.02)], [x + 0.03, y + 0.15, s * (W + 0.045)], [x, y - 0.05, s * (W + 0.05)]]), { mat: red, ...o });
    edge(-1, { over: ['post', 'step', 'farrail'], tag: 'side' });
    mesh(m, line.map(([x, y]) => [-1, -0.5, 0, 0.5, 1].map(k => [x, y, k * W])), { mat: paint('#e03038', 0.7), ring: false, over: ['side', 'post', 'step', 'farrail'], tag: 'slide' });
    edge(1, { over: ['side', 'slide', 'post', 'step', 'farrail'], tag: 'near' });
  });
  return m;
}

export const views = {
  topics: ['playground slide', 'a slide', 'slides work'],
  whole: { says: 'Climb up, sit down and slide!' },
  parts: {
    says: 'Climb the steps and hold the rails. The slide is smooth, so you go fast.',
    shows: [
      { name: 'Steps', hue: 'amber', of: [(s) => s.tag === 'step'], tells: 'They take you up to the top.', at: [-1.17, 0.44, 0.17] },
      { name: 'Rails', hue: 'cyan', of: ['steps'], tells: 'They are for holding on.', at: [-0.69, 1.82, -0.14] },
      { name: 'Slide', hue: 'pink', of: ['slide'], tells: 'It is smooth, so you go fast.', at: [1.22, 0.34, 0.01] },
      { name: 'Posts', hue: 'purple', of: ['posts'], tells: 'They hold the slide up.', at: [-0.39, 0.22, 0.35] },
    ],
  },
};
