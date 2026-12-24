/** Saturn and its rings, tipped toward the child. One unit is the planet's radius; the rings run from 1.24 to 2.27 of it. */
import { at, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { layers } from '../../kit/insides.mjs';

export const view = { from: [0, 3.4, 11], to: [0, 0, 0], fov: 21, size: 900 }, ground = false;
const bands = ['#c9a566', '#dcc08a', '#b98f52', '#e2cb98', '#cda868', '#d8b97e', '#b48a4e'].map(linear);

export function build() {
  const m = new Model(), hoop = (a, b, mat, tag, over) => { for (const back of [true, false]) mesh(m, [a, b].map(r => Array.from({ length: 73 }, (_, j) => { const w = (back ? Math.PI : 0) + (j / 72) * Math.PI; return [r * Math.cos(w), 0, r * Math.sin(w)]; })), { mat, ring: false, tag: back ? 'back' : tag, over: back ? undefined : ['ball', 'back', ...over], noShadow: true }); };
  const rings = [[1.24, 1.5, '#7d6a4c'], [1.53, 1.95, '#d9c193'], [2.03, 2.27, '#b59a6a']];
  m.move(at(0, 0, 0, 12), () => {
    m.part('ball', () => mesh(m, Array.from({ length: 60 }, (_, i) => { const v = -Math.PI / 2 + ((i + 0.02) / 59.04) * Math.PI; return circle(1, 84).map(([x, z]) => [x * Math.cos(v), 0.9 * Math.sin(v), z * Math.cos(v)]); }), { mat: { color: '#d3b478', gloss: 0.2, skin: ([x, y]) => { const u = (y + x * -0.2 + 1) * 6, i = Math.floor(u), f = u - i; return mix(bands[(i + 7) % 7], bands[(i + 8) % 7], f * f * (3 - 2 * f)); } }, tag: 'ball', over: 'back' }));
    m.part('rings', () => rings.forEach(([a, b, c], i) => hoop(a, b, paint(c, 0.2), `ring${i}`, [])));
  });
  return m;
}
/** What is thought to be inside: gas, then gas squeezed until it runs like metal, then a core of rock and ice. */
function inside(m) {
  const warm = (color, glow = 0) => ({ color, glow, gloss: 0 });
  layers(m, [0, 0, 0.1], [[0.85, warm('#d3b478'), 'gas'], [0.52, warm('#c9c0e0', 0.2), 'squeezed gas'], [0.22, warm('#ffd9a0', 0.6), 'core']]);
}

export const views = {
  topics: ['saturn'],
  whole: { says: 'Saturn is a giant planet with rings.' },
  parts: {
    says: 'The rings look solid, but they are pieces of ice and rock.',
    shows: [
      { name: 'Planet', hue: 'amber', of: ['ball'], tells: 'It is a giant ball of gas.', at: [-0.09, 0.23, -0.07] },
      { name: 'Rings', hue: 'cyan', of: ['rings'], tells: 'They are bits of ice and rock.', at: [1.4, 0.03, -0.01] },
    ],
  },
  inside: {
    says: 'You could not stand on Saturn, because it is made of gas. Only the core in the middle is rock.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Gas', hue: 'amber', of: ['gas'], tells: 'It is thin outside and thick inside.', at: [0.64, 0.23, 0.03] },
      { name: 'Squeezed gas', hue: 'purple', of: ['squeezed gas'], tells: 'It is pressed until it is runny.', at: [-0.34, -0.14, 0.15] },
      { name: 'Core', hue: 'pink', of: ['core'], tells: 'It is rock and ice.', at: [0.01, 0, 0.11] },
      { name: 'Rings', hue: 'cyan', of: ['rings'], tells: 'They are bits of ice and rock.', at: [1.4, 0.03, -0.01] },
    ],
  },
};
