/** A brass trumpet. Decimetres. */
import { Model, at, circle, turnY } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { smooth, tube, turned } from '../../kit/shapes.mjs';

export const view = { from: [-1.6, 2.4, 8.6], to: [0.0, 0.1, 0], fov: 25, size: 1000 }, ground = false;
const brass = { color: '#d9a326', metal: 1, gloss: 0.85 }, steel = { color: '#b9c3ce', metal: 1, gloss: 0.8 }, pearl = paint('#e2e6ec', 0.7);

export function build() {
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
    m.part('valves', () => { for (let i = 0; i < 3; i++) { const x = 0.42 - i * 0.27, o = { over: ['lead', ...(i ? [`v${i - 1}`] : [])] }; m.move(at(x, 0, 0), () => { m.lathe({ line: [[0.08, -0.62], [0.115, -0.58], [0.115, 0.5], [0.125, 0.52], [0.125, 0.58], [0.06, 0.6]], n: 32, mat: paint('#c98f16', 0.8), ...o, tag: 'valve' }); m.rod([0, 0.58, 0], [0, 0.76, 0], 0.03, steel, { over: 'valve', tag: 'stem' }); m.lathe({ line: [[0.09, 0.75], [0.1, 0.77], [0.1, 0.8], [0.08, 0.82]], n: 28, mat: pearl, over: ['stem', 'valve'] }); }); } });
    m.part('braces', () => { for (const x of [-0.6, 0.86]) m.rod([x, 0.35, -Z], [x, -0.35, -Z], 0.022, brass, { over: 'lead' }); m.hose({ pts: circle(0.1, 20).map(([x, y]) => [x - 0.42, y + 0.5, 0]).concat([[-0.32, 0.5, 0]]), r: 0.018, mat: brass, over: ['lead', 'bell', 'back'] }); });
  });
  return m;
}
