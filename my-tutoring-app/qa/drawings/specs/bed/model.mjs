/** A child's wooden bed with a white pillow and a blue quilt. Metres. */
import { Model, circle, rect, round } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { cushion, linear, mesh, mix, oval } from '../../kit/shapes.mjs';
import { dice } from '../../kit/parts.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-3.6, 3.0, 5.2], to: [0, 0.42, 0], fov: 23, size: 1000 };
const wood = paint('#a9713c', 0.4), dark = paint('#8f5c2e', 0.35), sheet = paint('#dfe5ee', 0.15);
const blue = linear('#1f5fb8'), pale = linear('#7fb2ea');

export function build() {
  const m = new Model(), W = 0.48;
  // Head end at the right, foot end at the left. The mattress is 1.9 by 0.9.
  const board = (x, h) => {
    m.ext({ pts: round([[-W - 0.05, 0.16], [W + 0.05, 0.16], [W + 0.05, h - 0.08], [0.2, h], [-0.2, h], [-W - 0.05, h - 0.08]], [0, 0, 0.05, 0.6, 0.6, 0.05]), axis: 'x', from: x - 0.03, to: x + 0.03, bevel: 0.012, mat: wood });
    for (const z of [-W - 0.05, W + 0.05]) { m.box({ x: [x - 0.045, x + 0.045], y: [0, h + 0.02], z: [z - 0.045, z + 0.045], bevel: 0.012, mat: dark }); m.ball({ at: [x, h + 0.06, z], r: 0.055, mat: dark }); }
  };
  m.part('frame', () => { board(1.02, 0.98); for (const z of [-W - 0.02, W + 0.02]) m.box({ x: [-0.97, 0.97], y: [0.2, 0.38], z: [z - 0.02, z + 0.02], bevel: 0.01, mat: wood, tag: 'rail' }); });
  m.part('mattress', () => cushion(m, { x: [-0.96, 0.96], y: [0.3, 0.56], z: [-0.46, 0.46], sq: 14, edge: 7, n: 80, mat: sheet, tag: 'mattress' }));
  m.part('pillow', () => cushion(m, { x: [0.5, 0.94], y: [0.53, 0.71], z: [-0.37, 0.37], sq: 5, edge: 2.3, n: 56, rows: 24, mat: paint('#f0f3f8', 0.15), on: 'mattress', shape: ([x, y, z]) => [x, y + 0.12 * (x - 0.5), z] }));
  m.part('quilt', () => {
    // It lies over the mattress and hangs down the side the child sees.
    const across = [[-0.485, 0.5], [-0.48, 0.58], [-0.42, 0.605], [-0.2, 0.62], [0, 0.625], [0.2, 0.62], [0.42, 0.605], [0.485, 0.575], [0.505, 0.53], [0.512, 0.47], [0.515, 0.4]];
    const cols = 60, rows = 40, pick = (v) => { const t = v * (across.length - 1), i = Math.min(across.length - 2, Math.floor(t)); return [0, 1].map(k => across[i][k] + (across[i + 1][k] - across[i][k]) * (t - i)); };
    const grid = Array.from({ length: cols + 1 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => { const x = -0.965 + (1.36 * i) / cols, [z, y] = pick(j / rows), hang = Math.max(0, (0.56 - y) * 3) * (z > 0), puff = 0.012 * Math.abs(Math.sin((x + 0.965) * 13.86) * Math.sin(j / rows * 6 * Math.PI)); return [x, y + puff * (1 - hang), z + puff + hang * 0.014 * Math.sin(x * 19)]; }));
    const patch = (p) => { const a = Math.floor((p[0] + 0.965) / 0.2267), b = p[1] < 0.56 && p[2] > 0.4 ? 5 : Math.floor((p[2] + 0.5) / 0.2); return mix(blue, pale, (a + b) % 2 ? 0.75 : 0); };
    mesh(m, grid, { mat: { color: '#1f5fb8', gloss: 0.15, skin: patch }, ring: false, on: 'mattress' });
    // The turned-back sheet.
    mesh(m, Array.from({ length: 9 }, (_, i) => Array.from({ length: rows + 1 }, (_, j) => { const [z, y] = pick(j / rows), u = i / 8; return [0.33 + 0.13 * u, y + 0.03 * Math.sin(u * Math.PI) ** 0.5 + 0.004, z + (z > 0.45 ? 0.012 : 0)]; })), { mat: sheet, ring: false, on: 'mattress' });
  });
  m.part('foot', () => board(-1.02, 0.7));
  return m;
}

/** Springs in the mattress, slats under it and soft filling in the pillow. */
function inside(m) {
  const steel = paint('#c3ccd8', 0.7), W = 0.48, rnd = dice(8);
  m.part('slats', () => { for (let i = 0; i < 11; i++) { const x = -0.88 + i * 0.176; m.box({ x: [x - 0.035, x + 0.035], y: [0.24, 0.27], z: [-W, W], bevel: 0.006, mat: wood, tag: 'slat' }); } });
  m.part('springs', () => { for (let k = 0; k < 4; k++) for (let i = 0; i < 9; i++) { const x = -0.84 + i * 0.21, z = -0.36 + k * 0.24; coil(m, [x, 0.33, z], [x, 0.53, z], 0.06, 3.5, 0.009, steel, { over: 'slat', plain: true }); } });
  m.part('filling', () => { for (let i = 0; i < 26; i++) { const x = 0.58 + 0.28 * rnd(), z = -0.3 + 0.6 * rnd(); oval(m, [x, 0.62 + 0.12 * (x - 0.5) + 0.04 * (rnd() - 0.5), z], [0.07, 0.045, 0.07], paint('#f0f3f8', 0.1), { n: 16, rows: 10 }); } });
}

export const views = {
  topics: ['a bed', 'beds', 'mattress'],
  whole: { says: 'A bed is a soft, warm place to sleep.' },
  parts: {
    says: 'The frame holds the mattress up. The quilt keeps you warm.',
    shows: [
      { name: 'Pillow', hue: 'pink', of: ['pillow'], tells: 'It is soft for your head.', at: [0.76, 0.63, 0.04] },
      { name: 'Quilt', hue: 'blue', of: ['quilt'], tells: 'It keeps you warm.', at: [0.03, 0.53, 0.12] },
      { name: 'Mattress', hue: 'cyan', of: ['mattress'], tells: 'It is the soft part you lie on.', at: [0.7, 0.51, 0.45] },
      { name: 'Frame', hue: 'orange', of: ['frame', 'foot'], tells: 'It keeps the bed off the floor.', at: [-0.86, 0.27, -0.42] },
    ],
  },
  inside: {
    says: 'When you lie down, the springs squash and push back up. That is why a bed feels bouncy.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Springs', hue: 'purple', of: ['springs'], tells: 'They squash down and push back up.', at: [-0.52, 0.17, -0.23] },
      { name: 'Slats', hue: 'orange', of: ['slats'], tells: 'They hold up the mattress.', at: [-0.54, -0.09, -0.2] },
      { name: 'Soft filling', hue: 'pink', of: ['filling'], tells: 'It makes the pillow puffy.', at: [0.74, 0.63, -0.04] },
    ],
  },
};
