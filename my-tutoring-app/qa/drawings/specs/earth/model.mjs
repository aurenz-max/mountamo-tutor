/** The Earth from space, leaning as it really does, with the Americas toward the child. One unit is its radius. */
import { rad, at, circle, Model } from '../../kit/solids.mjs';
import { mesh } from '../../kit/shapes.mjs';
import { place, draped, AMERICAS, GREENLAND } from '../../kit/globe.mjs';
import { layers } from '../../kit/insides.mjs';

export const view = { from: [0, 0.9, 9], to: [0, 0, 0], fov: 15.5, size: 900 }, ground = false;
const sea = { color: '#1557a8', gloss: 0.55 }, land = { color: '#3f8f3a', gloss: 0.06 }, dry = { color: '#b08a4a', gloss: 0.06 }, ice = { color: '#dfe8f2', gloss: 0.2 }, cloud = { color: '#eef3f9', gloss: 0.1 };
const MID = -84;

export function build() {
  const m = new Model(), on = place(MID, 1.004), high = place(MID, 1.02);
  m.move(at(0, 0, 0, -23.4), () => {
    m.part('sea', () => mesh(m, Array.from({ length: 49 }, (_, i) => Array.from({ length: 96 }, (_, j) => place(MID)([(j / 96) * 360, -89.99 + (i / 48) * 179.98]))), { mat: sea, tag: 'sea' }));
    m.part('land', () => { for (const c of AMERICAS) draped(m, c, on, { mat: land, over: 'sea', tag: 'land' }); });
    m.part('dry land', () => { for (const c of [[[-117, 34], [-112, 37], [-106, 36], [-103, 30], [-104, 25], [-109, 28], [-113, 32]], [[-70.5, -19], [-67, -20], [-67.5, -28], [-70, -33], [-71, -30], [-70, -24]]]) draped(m, c, place(MID, 1.007), { mat: dry, over: ['sea', 'land'], tag: 'land' }); });
    m.part('ice', () => { draped(m, GREENLAND, on, { mat: ice, over: 'sea', tag: 'land' }); draped(m, circle(1, 40).map(([x, y], i) => { const r = 17 + 2 * Math.sin(i * 1.7); return [x * r, y * r]; }), ([x, y]) => on([(Math.atan2(y, x) * 180) / Math.PI, -90 + Math.hypot(x, y)]), { mat: ice, over: 'sea', tag: 'land' }); });
    m.part('clouds', () => { for (const [lon, lat, w, h, lean] of [[-128, 24, 17, 3.6, 8], [-118, 19, 12, 2.6, 6], [-52, 34, 18, 3.4, 20], [-42, 41, 12, 2.6, 24], [-98, -4, 19, 3, -4], [-60, -2, 11, 2.6, 5], [-105, -34, 22, 3.8, -14], [-88, -42, 16, 3, -10], [-38, -38, 15, 3.2, -18], [-104, 53, 15, 3, 12], [-30, 12, 12, 2.8, 4]]) draped(m, circle(1, 60).map(([x, y]) => { const a = Math.atan2(y, x), k = 1 + 0.2 * Math.sin(3 * a + lon) + 0.13 * Math.sin(5 * a + lat), c = Math.cos(rad(lean)), s = Math.sin(rad(lean)); return [lon + k * (x * w * c - y * h * s), lat + k * (x * w * s + y * h * c)]; }), high, { mat: cloud, over: ['sea', 'land'], tag: 'cloud' }); });
  });
  return m;
}
/** Cut through the middle, at the real sizes. The crust is really far thinner than any line that could be drawn. */
function inside(m) {
  const rock = (color, glow = 0) => ({ color, glow, gloss: 0 });
  layers(m, [0, 0, 1.03], [[0.985, rock('#c3ccd8'), 'crust'], [0.955, rock('#c9542a', 0.2), 'mantle'], [0.546, rock('#ffa040', 0.6), 'outer core'], [0.19, rock('#fff0c0', 1), 'inner core']]);
}

export const views = {
  topics: ['earth', 'the earth', 'our planet', 'planet earth'],
  whole: { says: 'This is the Earth, our home in space.' },
  parts: {
    says: 'Most of the Earth is covered with sea. We live on the land.',
    shows: [
      { name: 'Sea', hue: 'blue', of: ['sea'], tells: 'It is salty water, and it is huge.', at: [-0.22, -0.43, 0.04] },
      { name: 'Land', hue: 'amber', of: ['land', 'dry land'], tells: 'It is where people live.', at: [0.26, -0.44, 0.72] },
      { name: 'Ice', hue: 'cyan', of: ['ice'], tells: 'It covers the coldest places.', at: [0.64, 0.73, 0.02] },
      { name: 'Clouds', hue: 'purple', of: ['clouds'], tells: 'They are tiny drops of water.', at: [-0.36, 0.6, 0.66] },
    ],
  },
  inside: {
    says: 'We stand on a thin crust of rock. Under it the Earth gets hotter and hotter, all the way to the core.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Crust', hue: 'cyan', of: ['crust'], tells: 'It is the thin rock we stand on.', at: [0.86, 0.46, 0.98], put: [88, 12] },
      { name: 'Mantle', hue: 'orange', of: ['mantle'], tells: 'It is hot rock that moves very slowly.', at: [-0.37, 0.66, 0.97] },
      { name: 'Outer core', hue: 'amber', of: ['outer core'], tells: 'It is metal so hot that it is runny.', at: [0.32, 0.17, 1.02] },
      { name: 'Inner core', hue: 'pink', of: ['inner core'], tells: 'It is a hard ball of very hot metal.', at: [0, 0, 1.04] },
    ],
  },
};
