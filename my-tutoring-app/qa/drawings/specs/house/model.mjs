/** A small house with a tiled roof. Metres. */
import { Model, at, circle, rect } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';

export const view = { from: [-7.5, 6.2, 15], to: [0, 1.95, 0], fov: 25, size: 1000 };
const wall = paint('#d8c9a3', 0.08), trim = paint('#e9ebee', 0.3), roof = paint('#a3301f', 0.2), brick = paint('#94452f', 0.08), door = paint('#1c5fa8', 0.45), glass = { color: '#3f8fc4', gloss: 1 };

export function build() {
  const m = new Model(), W = 1.9, D = 1.35, H = 1.95, P = 3.35, rise = P - H, L = Math.hypot(W, rise), deg = (Math.atan2(rise, W) * 180) / Math.PI;
  m.part('base', () => m.box({ x: [-W - 0.08, W + 0.08], y: [0, 0.16], z: [-D - 0.08, D + 0.08], bevel: 0.03, mat: paint('#7f8792', 0.1), tag: 'base' }));
  m.part('walls', () => {
    m.ext({ pts: [[-W, 0.16], [W, 0.16], [W, H], [0, P], [-W, H]], from: -D, to: D, mat: wall, tag: 'walls', over: 'base' });
    for (let y = 0.42; y < P - 0.2; y += 0.24) { const x = y < H ? W : (W * (P - y)) / rise; m.paint({ p: [[-x, y, D], [x, y, D]], n: [0, 0, 1], mat: paint('#a3936b'), width: 0.02, opacity: 0.7 }); if (y < H) m.paint({ p: [[-W, y, -D], [-W, y, D]], n: [-1, 0, 0], mat: paint('#a3936b'), width: 0.02, opacity: 0.7 }); }
  });
  const pane = (x0, y0, x1, y1) => {
    m.box({ x: [x0 - 0.08, x1 + 0.08], y: [y0 - 0.08, y1 + 0.08], z: [D, D + 0.07], bevel: 0.02, mat: trim, over: 'walls', tag: 'frame' });
    const mid = [(x0 + x1) / 2, (y0 + y1) / 2];
    for (const [a, b] of [[x0, mid[0] - 0.025], [mid[0] + 0.025, x1]]) for (const [c, d] of [[y0, mid[1] - 0.025], [mid[1] + 0.025, y1]]) { m.paint({ p: rect(a, c, b, d).map(q => [...q, D + 0.07]), n: [0, 0, 1], mat: glass }); m.paint({ p: [[a, d - (d - c) * 0.55, D + 0.07], [a, d, D + 0.07], [a + (b - a) * 0.6, d, D + 0.07]], n: [0, 0, 1], mat: paint('#bfe6fb'), opacity: 0.45 }); }
    m.box({ x: [x0 - 0.14, x1 + 0.14], y: [y0 - 0.16, y0 - 0.08], z: [D, D + 0.16], bevel: 0.02, mat: trim, over: ['walls', 'frame'] });
  };
  m.part('windows', () => {
    pane(-1.45, 0.95, -0.65, 1.7); pane(0.65, 0.95, 1.45, 1.7);
    m.ext({ pts: circle(0.3, 36, 0, 2.55), from: D, to: D + 0.07, bevel: 0.02, mat: trim, over: 'walls' }); m.paint({ p: circle(0.22, 36, 0, 2.55).map(q => [...q, D + 0.07]), n: [0, 0, 1], mat: glass });
    // Two more on the side wall.
    for (const z of [-0.62, 0.55]) { m.box({ x: [-W - 0.06, -W], y: [0.9, 1.68], z: [z - 0.36, z + 0.36], bevel: 0.02, mat: trim, over: 'walls' }); for (const s of [-1, 1]) m.paint({ p: [[0.98, 0.03], [1.6, 0.03], [1.6, 0.29], [0.98, 0.29]].map(([y, q]) => [-W - 0.06, y, z + s * q]), n: [-1, 0, 0], mat: glass }); }
  });
  m.part('door', () => {
    m.box({ x: [-0.46, 0.46], y: [0.16, 1.72], z: [D, D + 0.06], bevel: 0.02, mat: trim, over: 'walls', tag: 'jamb' });
    m.box({ x: [-0.37, 0.37], y: [0.16, 1.63], z: [D + 0.06, D + 0.1], bevel: 0.015, mat: door, over: 'jamb', tag: 'door' });
    for (const [a, b] of [[-0.29, -0.04], [0.04, 0.29]]) for (const [c, d] of [[0.3, 0.8], [0.92, 1.5]]) m.paint({ p: rect(a, c, b, d).map(q => [...q, D + 0.1]), n: [0, 0, 1], mat: paint('#123f73'), opacity: 0.75 });
    m.ball({ at: [0.28, 0.86, D + 0.14], r: 0.045, mat: { color: '#d8a834', metal: 1, gloss: 0.8 }, over: 'door' });
    m.box({ x: [-0.65, 0.65], y: [0, 0.14], z: [D + 0.09, D + 0.6], bevel: 0.03, mat: paint('#8b929c', 0.1), over: ['walls', 'door', 'jamb', 'base'] });
  });
  // The roof: two slabs of tiles that reach past the walls.
  m.part('roof', () => { for (const s of [1, -1]) m.move(at(0, P + 0.02, 0, s > 0 ? -deg : deg), () => {
    const x = s > 0 ? [0, L + 0.3] : [-L - 0.3, 0];
    m.box({ x, y: [0, 0.13], z: [-D - 0.25, D + 0.25], bevel: 0.025, mat: roof, over: ['walls', 'frame'], tag: 'roof' });
    for (let i = 1; i < 9; i++) { const q = s * (i * (L + 0.3)) / 9; m.paint({ p: [[q, 0.13, -D - 0.24], [q, 0.13, D + 0.24]], n: [0, 1, 0], mat: paint('#54150c'), width: 0.03, opacity: 0.8 }); }
    for (let i = 0; i < 9; i++) for (let z = -D - 0.1 + (i % 2) * 0.16; z < D + 0.24; z += 0.32) m.paint({ p: [[s * (i * (L + 0.3)) / 9, 0.13, z], [s * ((i + 1) * (L + 0.3)) / 9, 0.13, z]], n: [0, 1, 0], mat: paint('#54150c'), width: 0.02, opacity: 0.6 });
    m.paint({ p: [[x[0], 0.065, D + 0.25], [x[1], 0.065, D + 0.25]], n: [0, 0, 1], mat: trim, width: 0.1 });
  }); });
  m.part('chimney', () => {
    m.ext({ pts: [[0.85, 2.55], [1.35, 2.2], [1.35, 3.75], [0.85, 3.75]], from: -0.55, to: -0.05, mat: brick, over: 'roof', tag: 'stack' });
    for (let y = 2.75; y < 3.7; y += 0.16) { m.paint({ p: [[0.85, y, -0.05], [1.35, y, -0.05]], n: [0, 0, 1], mat: paint('#c9b7a6'), width: 0.018 }); m.paint({ p: [[0.85, y, -0.05], [0.85, y, -0.55]], n: [-1, 0, 0], mat: paint('#c9b7a6'), width: 0.018 }); }
    m.box({ x: [0.78, 1.42], y: [3.75, 3.88], z: [-0.62, 0.02], bevel: 0.025, mat: paint('#9aa1ab', 0.1), over: ['stack', 'roof'] });
  });
  return m;
}

/** What the walls hide: the beams under the roof, the water pipes, the wires and the way out for the smoke. */
function inside(m) {
  const W = 1.9, D = 1.35, H = 1.95, P = 3.35, steel = paint('#c3ccd8', 0.5), beam = paint('#b57a3c', 0.2);
  m.part('beams', () => { for (const z of [-1.1, -0.37, 0.37, 1.1]) { m.box({ x: [-W + 0.05, W - 0.05], y: [H - 0.05, H + 0.05], z: [z - 0.04, z + 0.04], bevel: 0.01, mat: beam }); for (const s of [-1, 1]) m.rod([s * (W - 0.08), H + 0.05, z], [0, P - 0.1, z], 0.05, beam, { n: 10 }); } m.rod([0, P - 0.1, -1.2], [0, P - 0.1, 1.2], 0.05, beam, { n: 10 }); });
  m.part('pipes', () => { const p = (pts) => m.hose({ pts, r: 0.035, mat: steel }); p([[-1.6, 0.2, 1.0], [-1.6, 0.2, 0.2], [-1.6, 0.9, 0.2]]); p([[-1.6, 0.2, 0.2], [-0.6, 0.2, 0.2], [-0.6, 0.75, 0.2]]);
    m.box({ x: [-1.75, -1.3], y: [0.72, 0.86], z: [0.1, 0.5], bevel: 0.03, mat: steel }); m.hose({ pts: smooth([[-1.6, 0.9, 0.2], [-1.6, 1.08, 0.2], [-1.52, 1.12, 0.28], [-1.5, 1.02, 0.32]], 8), r: 0.03, mat: steel }); m.box({ x: [-1.1, -0.1], y: [0.32, 0.72], z: [-0.1, 0.5], r: 0.08, bevel: 0.05, mat: steel }); });
  m.part('wires', () => { const w = (pts) => m.hose({ pts, r: 0.02, mat: steel }); w([[0.1, 0.3, -0.9], [0.1, 1.84, -0.9], [-1.0, 1.84, -0.3], [-1.0, 1.66, -0.3]]); w([[0.1, 1.84, -0.9], [0.45, 1.84, 0.5], [0.45, 1.62, 0.5]]); for (const [x, y, z] of [[-1.0, 1.57, -0.3], [0.45, 1.53, 0.5]]) m.ball({ at: [x, y, z], r: 0.11, mat: { color: '#fff6d8', glow: 1, gloss: 0 } }); m.box({ x: [0, 0.2], y: [0.9, 1.2], z: [-0.95, -0.85], bevel: 0.015, mat: steel }); });
  m.part('fire', () => { m.box({ x: [0.62, 1.58], y: [0.18, 1.0], z: [-0.7, -0.05], bevel: 0.04, mat: brick, tag: 'hearth' }); m.box({ x: [0.8, 1.4], y: [0.22, 0.76], z: [-0.05, -0.02], r: 0.12, mat: { color: '#ffd27a', glow: 1, gloss: 0 }, over: 'hearth' }); m.box({ x: [0.92, 1.28], y: [1.0, 3.88], z: [-0.48, -0.12], bevel: 0.02, mat: brick, over: 'hearth' }); });
}

export const views = {
  topics: ['a house', 'the house', 'houses', 'inside a home', 'parts of a home'],
  whole: { says: 'A house keeps people warm, dry and safe.' },
  parts: {
    says: 'The roof keeps the rain out. The walls hold up the roof.',
    shows: [
      { name: 'Roof', hue: 'orange', of: ['roof'], tells: 'It keeps the rain and sun out.', at: [-1.36, 2.08, -0.52] },
      { name: 'Chimney', hue: 'purple', of: ['chimney'], tells: 'It lets the smoke out.', at: [1.03, 2.82, -0.16] },
      { name: 'Windows', hue: 'cyan', of: ['windows'], tells: 'They let the light in.', at: [-0.84, 1.05, 0.93] },
      { name: 'Door', hue: 'pink', of: ['door'], tells: 'It lets people in and out.', at: [-0.02, 0.84, 1.41] },
      { name: 'Walls', hue: 'amber', of: ['walls'], tells: 'They hold up the roof.', at: [0.09, 1.81, -0.04] },
      { name: 'Base', hue: 'blue', of: ['base'], tells: 'It keeps the house off the ground.', at: [-1.23, -0.73, -0.38] },
    ],
  },
  inside: {
    says: 'Beams hold up the roof. Pipes bring water. Wires bring electricity to the lights. Smoke goes up the chimney.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Beams', hue: 'purple', of: ['beams'], tells: 'They hold up the roof.', at: [0.53, 2.88, 0.14] },
      { name: 'Water pipes', hue: 'blue', of: ['pipes'], tells: 'They bring water to the sink and tub.', at: [-0.89, 0.57, 0.47] },
      { name: 'Wires', hue: 'amber', of: ['wires'], tells: 'They bring electricity to the lights.', at: [0.65, 1.39, 0.15] },
      { name: 'Fireplace', hue: 'orange', of: ['fire'], tells: 'It keeps the room warm.', at: [1.02, 0.7, -0.14] },
    ],
  },
};
