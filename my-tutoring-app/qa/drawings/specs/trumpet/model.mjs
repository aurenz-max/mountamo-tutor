/** A brass trumpet. Decimetres. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';
import { through } from '../../kit/parts.mjs';
import { flow } from '../../kit/workings.mjs';
import { coil } from '../../kit/insides.mjs';

export const view = { from: [-1.6, 2.4, 8.6], to: [0.0, 0.1, 0], fov: 25, size: 1000 }, ground = false;
const brass = { color: '#d9a326', metal: 1, gloss: 0.85 }, steel = { color: '#b9c3ce', metal: 1, gloss: 0.8 }, pearl = paint('#e2e6ec', 0.7);

/** `down`: how far each of the three valves is pushed. */
export function build({ down = [0, 0, 0] } = {}) {
  const m = new Model(), r = 0.062, Z = 0.13;
  m.move(at(0, 0, 0, 6), () => {
    // One long pipe: in at the right, round the front bend, back, and out through the bell on the left.
    m.part('pipe', () => tube(m, smooth([[1.7, 0.35, -Z], [0, 0.35, -Z], [-0.85, 0.35, -Z], [-1.12, 0.22, -Z], [-1.2, 0, -Z], [-1.12, -0.22, -Z], [-0.85, -0.35, -Z], [0.1, -0.35, -Z]], 60), r, brass, { n: 18, tag: 'lead' }));
    m.part('mouthpiece', () => m.move(at(1.68, 0.35, -Z).multiply(at(0, 0, 0, -90)), () => m.lathe({ line: [[0.05, 0], [0.05, 0.28], [0.07, 0.36], [0.13, 0.46], [0.15, 0.5], [0.15, 0.54], [0.11, 0.55]], n: 32, mat: steel, over: 'lead' })));
    m.part('bell', () => {
      tube(m, smooth([[-0.4, 0.35, Z], [0.7, 0.35, Z], [1.08, 0.24, Z], [1.18, 0, Z], [1.08, -0.24, Z], [0.7, -0.35, Z], [0.15, -0.35, Z]], 60), r * 1.05, brass, { n: 18, over: ['lead', 'valve'], tag: 'back' });
      m.move(at(-0.3, 0.35, Z).multiply(turnY(-5)).multiply(at(0, 0, 0, 90)), () => {
        const line = smooth([[0.066, 0], [0.075, 0.5], [0.1, 0.95], [0.17, 1.3], [0.32, 1.55], [0.56, 1.7], [0.62, 1.72]], 40);
        turned(m, line.map(([a, b]) => [a * 0.96, b + 0.01]).slice(16), { n: 64, mat: { ...brass, color: '#8a5f12' }, flip: true, over: ['lead'], tag: 'throat' });
        turned(m, line, { n: 64, mat: brass, over: ['lead', 'back', 'throat'], tag: 'bell' });
        tube(m, circle(0.62, 64).map(([x, z]) => [x, 1.72, z]), 0.024, brass, { n: 10, loop: true, up: [0, 1, 0], over: ['bell', 'throat', 'lead'] });
      });
    });
    m.part('valves', () => { for (let i = 0; i < 3; i++) { const x = 0.42 - i * 0.27, o = { over: ['lead', ...(i ? [`v${i - 1}`] : [])] }; m.move(at(x, 0, 0), () => { m.lathe({ line: [[0.08, -0.62], [0.115, -0.58], [0.115, 0.5], [0.125, 0.52], [0.125, 0.58], [0.06, 0.6]], n: 32, mat: paint('#c98f16', 0.8), ...o, tag: 'valve' }); m.rod([0, 0.58, 0], [0, 0.76 - down[i], 0], 0.03, steel, { over: 'valve', tag: 'stem' }); m.lathe({ line: [[0.09, 0.75], [0.1, 0.77], [0.1, 0.8], [0.08, 0.82]].map(([r, y]) => [r, y - down[i]]), n: 28, mat: pearl, over: ['stem', 'valve'] }); }); } });
    m.part('braces', () => { for (const x of [-0.6, 0.86]) m.rod([x, 0.35, -Z], [x, -0.35, -Z], 0.022, brass, { over: 'lead' }); m.hose({ pts: circle(0.1, 20).map(([x, y]) => [x - 0.42, y + 0.5, 0]).concat([[-0.32, 0.5, 0]]), r: 0.018, mat: brass, over: ['lead', 'bell', 'back'] }); });
  });
  return m;
}

/** The way the air goes, the pistons in the three valves, and the springs under them. */
function inside(m, { t, down = [0, 0, 0] } = {}) {
  const Z = 0.13, air = { color: '#8fd3ff', gloss: 0.5 };
  m.move(at(0, 0, 0, 6), () => {
    m.part('air', () => {
      const run = (pts, tag) => { m.hose({ pts: smooth(pts, 50), r: 0.032, mat: air, tag }); flow(m, 'air', smooth(tag === 'in' ? pts : [...pts].reverse(), 40), { t, loop: 12, gap: 0.24, r: 0.045, over: [tag] }); };
      run([[2.2, 0.35, -Z], [1.7, 0.35, -Z], [0, 0.35, -Z], [-0.85, 0.35, -Z], [-1.12, 0.22, -Z], [-1.2, 0, -Z], [-1.12, -0.22, -Z], [-0.85, -0.35, -Z], [-0.12, -0.35, -Z]], 'in');
      run([[-0.4, 0.35, Z], [0.7, 0.35, Z], [1.08, 0.24, Z], [1.18, 0, Z], [1.08, -0.24, Z], [0.7, -0.35, Z], [0.42, -0.35, Z]], 'back');
      m.move(at(-0.3, 0.35, Z).multiply(turnY(-5)).multiply(at(0, 0, 0, 90)), () => turned(m, smooth([[0.032, 0], [0.04, 0.5], [0.06, 0.95], [0.12, 1.3], [0.25, 1.55], [0.44, 1.7]], 30), { n: 44, mat: air, tag: 'horn' }));
      flow(m, 'air', [[-0.4, 0.42, Z + 0.06], [-1.5, 0.46, Z], [-2.45, 0.42, Z - 0.12]], { t, loop: 12, gap: 0.24, r: 0.05, over: ['horn', 'in', 'back'] });
    });
    m.part('pistons', () => { for (let i = 0; i < 3; i++) { const x = 0.42 - i * 0.27; m.move(at(x, -down[i], 0), () => { m.lathe({ line: [[0.09, -0.36], [0.09, 0.46]], n: 28, mat: steel, over: ['in', 'back'], tag: 'piston' }); for (const y of [-0.24, -0.02, 0.2]) m.ext({ pts: circle(0.042, 16, 0, y), from: 0.088, to: 0.094, mat: paint('#12161f'), over: 'piston' }); m.rod([0, 0.46, 0], [0, 0.76, 0], 0.03, steel, { over: 'piston' }); }); } });
    m.part('springs', () => { for (let i = 0; i < 3; i++) { const x = 0.42 - i * 0.27; coil(m, [x, -0.6, 0], [x, -0.37 - down[i], 0], 0.075, 4, 0.016, steel); } });
  });
}

export const views = {
  topics: ['trumpet', 'trumpets'],
  whole: { says: 'A trumpet makes music when you blow into it.' },
  parts: {
    says: 'Blow in at the small end. The sound comes out of the bell.',
    shows: [
      { name: 'Mouthpiece', hue: 'pink', of: ['mouthpiece'], tells: 'It is where you buzz your lips.', at: [2.09, 0.57, -0.12] },
      { name: 'Valves', hue: 'purple', of: ['valves'], tells: 'They change the note when you push.', at: [-0.11, -0.44, 0.23] },
      { name: 'Pipe', hue: 'blue', of: ['pipe', (s) => s.tag === 'back'], tells: 'It carries the air round and round.', at: [0.94, 0.44, 0.04] },
      { name: 'Bell', hue: 'amber', of: ['bell'], tells: 'It sends the sound out loud.', at: [-1.89, 0.15, -0.01] },
    ],
  },
  inside: {
    says: 'Your lips shake the air in the pipe. Pushing a valve sends the air a longer way, and the note goes lower.',
    build: () => { const m = build(); inside(m); return m; },
    motion: { seconds: 6, frames: 48, build: (t) => { const down = [0.08, 0.38, 0.68].map(a => through(t, [[a, 0], [a + 0.05, 0.14], [a + 0.19, 0.14], [a + 0.24, 0]])), m = build({ down }); inside(m, { t, down }); return m; } },
    shows: [
      { name: 'Air', hue: 'cyan', of: ['air'], tells: 'It shakes all the way through the pipe.', at: [-1.88, 0.08, -0.27] },
      { name: 'Pistons', hue: 'purple', of: ['pistons'], tells: 'They open and close the way for air.', at: [-0.11, -0.27, 0.12] },
      { name: 'Springs', hue: 'amber', of: ['springs'], tells: 'They push the pistons back up.', at: [-0.05, -0.52, -0.04] },
    ],
  },
};
