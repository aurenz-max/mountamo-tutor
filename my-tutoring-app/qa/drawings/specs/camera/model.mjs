/** A camera with a round lens. Decimetres times two. */
import { at, turnX, circle, Model } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, turned } from '../../kit/shapes.mjs';

export const view = { from: [-3.4, 2.2, 8.4], to: [0, 0.95, 0.2], fov: 23, size: 950 };
const black = paint('#23272f', 0.3), silver = { color: '#b9c1cc', metal: 0.8, gloss: 0.6 }, dark = paint('#14171d', 0.5), glass = { color: '#1c3f7a', gloss: 1 }, red = paint('#c0182a', 0.5);

export function build() {
  const m = new Model(), o = ['body'];
  m.part('body', () => { m.box({ x: [-1.3, 1.3], y: [0, 1.5], z: [-0.38, 0.38], r: 0.16, bevel: 0.05, mat: black, tag: 'body' }); });
  m.part('top', () => { m.box({ x: [-1.3, 1.3], y: [1.32, 1.62], z: [-0.36, 0.36], r: 0.1, bevel: 0.05, mat: silver, over: o, tag: 'top' }); });
  m.part('viewfinder', () => { m.ext({ pts: [[-0.46, 1.58], [0.46, 1.58], [0.28, 1.95], [-0.28, 1.95]], from: -0.3, to: 0.34, bevel: 0.04, mat: silver, over: [...o, 'top'], tag: 'hump' }); });
  m.part('flash', () => m.box({ x: [-0.22, 0.22], y: [1.67, 1.87], z: [0.34, 0.38], r: 0.03, bevel: 0.01, mat: { color: '#f4f7ff', glow: 0.7, gloss: 0.7 }, over: [...o, 'top', 'hump'] }));
  m.part('button', () => { m.move(at(-0.92, 1.62, 0.05), () => { turned(m, [[0.2, 0], [0.2, 0.07], [0.001, 0.08]], { n: 36, mat: silver, over: ['top', 'body'], tag: 'collar' }); turned(m, [[0.11, 0.07], [0.11, 0.15], [0.08, 0.17], [0.001, 0.17]], { n: 32, mat: red, over: ['collar', 'top'] }); }); });
  m.part('dial', () => m.move(at(0.88, 1.62, 0.05), () => turned(m, [[0.24, 0], [0.24, 0.13], [0.2, 0.16], [0.001, 0.16]], { n: 48, k: (a, y) => 1 + (y < 0.14 ? 0.02 * Math.sign(Math.sin(a * 24)) : 0), mat: dark, over: ['top', 'body', 'hump'] })));
  m.part('lens', () => m.move(at(0, 0.74, 0.36).multiply(turnX(90)), () => { const l = [...o, 'top']; turned(m, [[0.66, 0], [0.66, 0.1], [0.6, 0.12], [0.6, 0.42]], { n: 72, mat: dark, over: l, tag: 'barrel' }); turned(m, [[0.6, 0.4], [0.62, 0.42], [0.62, 0.66], [0.6, 0.68]], { n: 72, k: (a, y) => 1 + (y > 0.41 && y < 0.67 ? 0.008 * Math.sign(Math.sin(a * 36)) : 0), mat: black, over: [...l, 'barrel'], tag: 'grip' }); turned(m, [[0.6, 0.68], [0.6, 0.9], [0.56, 0.92], [0.5, 0.92], [0.44, 0.74]], { n: 72, mat: silver, over: [...l, 'barrel', 'grip'], tag: 'front' }); }));
  m.part('glass', () => m.move(at(0, 0.74, 0.36).multiply(turnX(90)), () => { const g = [...o, 'top', 'barrel', 'grip', 'front']; turned(m, smooth([[0.45, 0.72], [0.3, 0.8], [0.001, 0.84]], 10), { n: 56, mat: glass, over: g, tag: 'glass' }); }));
  m.part('glass', () => { for (const [x, y, r] of [[-0.15, 0.92, 0.09], [0.14, 0.6, 0.045]]) m.keep({ faces: [{ kind: 'cap', holes: [], n: [0, 0, 1], p: circle(r, 24, x, y).map(p => [...p, 1.21]) }], mat: { color: '#cfe6ff', glow: 0.6, gloss: 0 }, over: ['glass', 'front', 'grip', 'barrel', 'body', 'top'], noShadow: true }); });
  return m;
}
/** Light goes through the lens glasses, which bend it, past the shutter, and lands on the sensor upside down. */
function inside(m) {
  const pale = paint('#c3ccd8', 0.6), light = { color: '#ffe48a', glow: 1, gloss: 0 }, Y = 0.74;
  m.part('sensor', () => m.box({ x: [-0.42, 0.42], y: [Y - 0.3, Y + 0.3], z: [-0.28, -0.24], bevel: 0.01, mat: pale, tag: 'sensor' }));
  m.part('shutter', () => { for (const s of [0, 1]) m.box({ x: [-0.5, 0.5], y: s ? [Y + 0.14, Y + 0.42] : [Y - 0.42, Y - 0.14], z: [-0.04, -0.01], bevel: 0.006, mat: pale, over: 'sensor', tag: 'shutter' }); });
  m.part('lens glasses', () => m.move(at(0, Y, 0).multiply(turnX(90)), () => { for (const [z, r, t] of [[0.55, 0.3, 0.05], [0.85, 0.36, 0.05], [1.12, 0.44, 0.07]]) turned(m, smooth([[0.001, z - t], [r * 0.7, z - t * 0.6], [r, z], [r * 0.7, z + t * 0.6], [0.001, z + t]], 16), { n: 48, mat: pale, over: ['sensor', 'shutter', `g${z}`], tag: 'lensglass', noShadow: true }); }));
  m.part('battery', () => m.box({ x: [-1.2, -0.72], y: [0.1, 1.15], z: [-0.24, 0.24], r: 0.05, bevel: 0.03, mat: pale }));
  m.part('light', () => { for (const s of [-1, 1]) m.hose({ pts: [[0, Y + s * 0.3, 2.1], [0, Y + s * 0.3, 1.12], [0, Y + s * 0.12, 0.5], [0, Y - s * 0.2, -0.22]], r: 0.018, mat: light, over: ['sensor', 'shutter', 'lensglass'], noShadow: true }); });
}

export const views = {
  topics: ['camera', 'cameras'],
  whole: { says: 'Say cheese! A camera takes pictures.' },
  parts: {
    says: 'Look through the little window, point the lens and press the button.',
    shows: [
      { name: 'Button', hue: 'pink', of: ['button'], tells: 'It takes the picture.', at: [-0.9, 1.69, 0.06] },
      { name: 'Flash', hue: 'amber', of: ['flash'], tells: 'It makes a quick, bright light.', at: [-0.1, 1.76, 0.32] },
      { name: 'Dial', hue: 'orange', of: ['dial'], tells: 'It picks how the camera works.', at: [0.98, 1.69, 0.1] },
      { name: 'Lens', hue: 'blue', of: ['lens'], tells: 'It lets in light and makes it sharp.', at: [-0.45, 0.99, 0.65] },
      { name: 'Glass', hue: 'cyan', of: ['glass'], tells: 'It is clear and curved.', at: [-0.05, 0.74, 1.17] },
      { name: 'Body', hue: 'purple', of: ['body', 'top', 'viewfinder'], tells: 'It keeps other light out.', at: [-0.82, 1.08, -0.3] },
    ],
  },
  inside: {
    says: 'Light goes in through the lens. The shutter opens for a blink, and the sensor catches the picture.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Light', hue: 'amber', of: ['light'], tells: 'It comes from what you point at.', at: [0.5, 0.18, 1.17] },
      { name: 'Lens glasses', hue: 'cyan', of: ['lens glasses'], tells: 'They bend the light to make it sharp.', at: [0.17, 0.81, 0.9] },
      { name: 'Shutter', hue: 'pink', of: ['shutter'], tells: 'It opens and shuts very fast.', at: [-0.22, 1, -0.16] },
      { name: 'Sensor', hue: 'purple', of: ['sensor'], tells: 'It turns light into a picture.', at: [-0.2, 0.68, -0.33] },
      { name: 'Battery', hue: 'orange', of: ['battery'], tells: 'It gives the camera its power.', at: [-0.95, 0.84, -0.03] },
    ],
  },
};
