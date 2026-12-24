/** The sun: a glowing ball with streaming rays. Its rays turn slowly. No true size; it is seen in the sky. */
import { Model, at } from '../../kit/solids.mjs';
import { linear, mesh, mix } from '../../kit/shapes.mjs';
import { layers } from '../../kit/insides.mjs';

export const view = { from: [0, 0, 9], to: [0, 0, 0], fov: 26, size: 1000 }, ground = false;
const gold = linear('#f7a600'), hot = linear('#ffd84a');

export function build(t = 0) {
  const m = new Model(), N = 12;
  m.part('rays', () => m.move(at(0, 0, 0, (-360 / N) * 2 * t), () => {
    for (let i = 0; i < N; i++) {
      const long = i % 2 ? 0.42 : 0.72;
      // A ray is a tapering spike with a ridge down its middle, so one side is in the light.
      m.move(at(0, 0, 0, (i * 360) / N), () => mesh(m, Array.from({ length: 9 }, (_, k) => { const u = k / 8, w = 0.24 * (1 - u) ** 0.8 + 0.004; return Array.from({ length: 12 }, (_, j) => { const a = (j / 12) * 2 * Math.PI; return [0.97 + long * u, w * Math.cos(a), w * 0.55 * Math.sin(a)]; }); }), { mat: { color: '#f08c00', gloss: 0.4, glow: 0.45 }, tag: 'ray' }));
    }
  }));
  m.part('sun', () => mesh(m, Array.from({ length: 41 }, (_, i) => { const v = (i / 40) * Math.PI, r = Math.sin(v); return Array.from({ length: 64 }, (_, j) => { const a = (j / 64) * 2 * Math.PI; return [Math.max(1e-4, r) * Math.cos(a), -Math.cos(v), Math.max(1e-4, r) * Math.sin(a)]; }); }), { mat: { color: '#f7a600', gloss: 0.35, glow: 0.55, skin: (p) => mix(gold, hot, p[2] ** 2 * 0.75) }, over: 'ray' }));
  return m;
}
export const motion = { seconds: 8, frames: 24, build, turn: 16 };

/** Cut through the middle. The core reaches a quarter of the way out, and the bubbling layer starts at seven tenths. */
function inside(m) {
  const fire = (color, glow) => ({ color, glow, gloss: 0 });
  layers(m, [0, 0, 1], [[0.89, fire('#e8862a', 0.6), 'bubbling'], [0.62, fire('#ffc04a', 0.8), 'glowing'], [0.22, fire('#fff3c0', 1.1), 'core']]);
}

export const views = {
  topics: ['the sun', 'our sun', 'sunshine', 'sunlight'],
  whole: { says: 'The Sun is a star. It gives us light and heat.' },
  parts: {
    says: 'The Sun is a huge ball of hot gas. Its light shines out every way.',
    shows: [
      { name: 'Hot ball', hue: 'orange', of: ['sun'], tells: 'It is much bigger than the Earth.', at: [0, 0, 0] },
      { name: 'Light', hue: 'amber', of: ['rays'], tells: 'It travels all the way to us.', at: [-0.59, -1.03, 0] },
    ],
  },
  inside: {
    says: 'The Sun makes its heat and light in the core. Slowly the light works its way out, and then it flies to us.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Core', hue: 'pink', of: ['core'], tells: 'It is the hottest part, where light is made.', at: [0, 0, 1.01] },
      { name: 'Glowing layer', hue: 'amber', of: ['glowing'], tells: 'It passes the light along.', at: [0.3, 0.3, 1] },
      { name: 'Bubbling layer', hue: 'orange', of: ['bubbling'], tells: 'It bubbles like boiling water.', at: [-0.6, -0.4, 1] },
    ],
  },
};
