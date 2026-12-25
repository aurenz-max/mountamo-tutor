/** An open-wheeled racing car. Metres; it faces left. */
import { at, circle, rect, round } from '../../kit/solids.mjs';
import { M, paint } from '../../kit/materials.mjs';
import { smooth } from '../../kit/shapes.mjs';
import { Laid, written } from '../../kit/laid.mjs';
import { axle, engine, gearbox, hoses, steering, stepOf, tank } from '../../kit/workings.mjs';

export const view = { from: [-5.5, 4, 9.5], to: [0, 0.5, 0], fov: 24, size: 1050 };

/** `loop`: the wheels turn, and dark slots in them show it. */
export function build({ t = 0, loop } = {}) {
  const m = new Laid(), red = paint('#cc1f28', 0.8), dk = paint('#2a3140', 0.4), w = paint('#eceef2', 0.5), tyre = (x, r, z0, z1, near) => { m.ext({ pts: circle(r, 56, x, r), from: z0, to: z1, bevel: 0.05, mat: M.rubber, crease: 60 }); if (near) { m.lines([[...circle(r * 0.82, 48, x, r), [x + r * 0.82, r]]], z1, 0.035, paint('#e8c02a')); m.ext({ pts: circle(r * 0.6, 40, x, r), from: z1, to: z1 + 0.02, bevel: 0.01, mat: M.steel, crease: 60 }); if (loop) for (let i = 0; i < 5; i++) m.move(at(x, r, 0, i * 72 + stepOf(t, loop, 5)), () => m.ext({ pts: [[r * 0.27, -r * 0.05], [r * 0.5, -r * 0.13], [r * 0.5, r * 0.13], [r * 0.27, r * 0.05]], from: z1 + 0.02, to: z1 + 0.022, mat: dk, loop })); m.ext({ pts: circle(r * 0.18, 24, x, r), from: z1 + 0.02, to: z1 + 0.08, bevel: 0.02, mat: red }); } };
  m.part('wheels', () => { tyre(-1.55, 0.36, -1.0, -0.68); tyre(1.45, 0.4, -1.02, -0.62); });
  m.part('axles', () => { for (const x of [-1.55, 1.45]) { m.rod([x, 0.4, -0.7], [x, 0.4, 0.7], 0.035, M.steel, { n: 8 }); m.rod([x - 0.25, 0.3, -0.2], [x, 0.36, 0.7], 0.02, dk, { n: 8 }); } });
  m.part('wing', () => { m.box({ x: [1.75, 1.85], y: [0.4, 0.98], z: [-0.12, 0.12], mat: dk }); m.box({ x: [1.65, 2.15], y: [0.98, 1.05], z: [-0.78, 0.78], bevel: 0.02, mat: red }); m.ext({ pts: rect(1.58, 0.72, 2.2, 1.18), from: -0.84, to: -0.78, mat: dk }); });
  m.part('floor', () => m.box({ x: [-1.0, 1.7], y: [0.1, 0.18], z: [-0.62, 0.62], bevel: 0.02, mat: dk }));
  m.part('body', () => { m.ext({ pts: round([[-2.35, 0.18], [1.75, 0.18], [1.75, 0.62], [0.95, 1.0], [0.6, 1.0], [0.45, 0.62], [-0.35, 0.62], [-0.6, 0.55], [-2.35, 0.28]], [0.03, 0.05, 0.1, 0.1, 0.06, 0.05, 0.05, 0.2, 0.03]), from: -0.26, to: 0.26, bevel: 0.08, mat: red }); });
  m.part('driver', () => { m.ball({ at: [0.1, 0.8, 0.0], r: 0.23, mat: paint('#e8b41e', 0.7) }); m.box({ x: [-0.13, -0.02], y: [0.75, 0.88], z: [-0.12, 0.19], bevel: 0.03, mat: paint('#141a26', 0.8) }); m.hose({ pts: smooth([[-0.62, 0.6, 0], [-0.4, 0.98, 0.1], [0.1, 1.06, 0.24], [0.5, 0.92, 0.24]], 14), r: 0.028, mat: dk }); });
  m.part('body', () => { m.ext({ pts: round([[-0.45, 0.18], [1.35, 0.18], [1.25, 0.5], [0.4, 0.64], [-0.35, 0.6]], [0.1, 0.1, 0.12, 0.15, 0.1]), from: 0.26, to: 0.64, bevel: 0.07, mat: red }); m.ext({ pts: circle(0.18, 36, 0.35, 0.39), from: 0.64, to: 0.645, mat: w }); m.lines(written('7', 0.35, 0.39, 0.2), 0.645, 0.04, dk); });
  m.part('nose', () => { m.ext({ pts: rect(-2.75, 0.1, -2.2, 0.17), from: -0.92, to: 0.92, bevel: 0.02, mat: w }); m.box({ x: [-2.78, -2.15], y: [0.08, 0.36], z: [0.9, 0.95], bevel: 0.01, mat: red }); });
  m.part('wing', () => m.ext({ pts: round(rect(1.58, 0.72, 2.2, 1.18), 0.05), from: 0.78, to: 0.84, mat: red }));
  m.part('wheels', () => { tyre(-1.55, 0.36, 0.68, 1.0, true); tyre(1.45, 0.4, 0.62, 1.02, true); });
  return m;
}
export const motion = { seconds: 5, frames: 24, build: (t) => build({ t, loop: 25 }) };

// ── Views ────────────────────────────────────────────────────────────────────
/** A racing car's engine sits behind the driver, and turns the back wheels. Made far to near: this drawing is laid in order. */
function inside(m) {
  axle(m, { x: 1.45, y: 0.4, w: 0.6, r: 0.035 });
  gearbox(m, { x: [1.24, 1.42], y: 0.42, r: 0.16 });
  engine(m, { x: [0.72, 1.22], y: [0.24, 0.62], w: 0.36, n: 4, fan: false });
  tank(m, { x: [0.36, 0.66], y: [0.24, 0.6], z: [-0.18, 0.18], part: 'fuel' });
  hoses(m, 'fuel', [[[0.64, 0.5, 0.12], [0.7, 0.52, 0.22], [0.82, 0.5, 0.22]]], 0.018);
  steering(m, { at: [-0.32, 0.7, 0], foot: [-1.45, 0.38, 0], r: 0.15 });
}
export const views = {
  topics: ['race car', 'racing car'],
  whole: { says: 'A race car is built low and light, to go very fast.' },
  parts: {
    says: 'The wings push the car down onto the track. The wide wheels help it grip.',
    shows: [
      { name: 'Front wing', hue: 'orange', of: ['nose'], at: [-2.45, 0.17, 0.5], tells: 'It pushes the front wheels down.' },
      { name: 'Driver', hue: 'pink', of: ['driver'], at: [0.12, 0.9, 0.2], tells: 'They steer and make it go fast.' },
      { name: 'Body', hue: 'blue', of: ['body'], at: [-1.4, 0.4, 0.26], tells: 'It is smooth, so air slides past.' },
      { name: 'Back wing', hue: 'purple', of: ['wing'], at: [1.9, 1.05, 0.2], tells: 'It pushes the back wheels down.' },
      { name: 'Wheels', hue: 'cyan', of: ['wheels'], at: [1.45, 0.12, 1.02], tells: 'They grip the track.' },
    ],
  },
  inside: {
    says: 'The engine sits behind the driver. It turns the back wheels to push the car along.',
    build: () => { const m = build(); inside(m); return m; },
    shows: [
      { name: 'Driver', hue: 'pink', of: ['driver'], at: [0.12, 0.9, 0.2], tells: 'They steer and make it go fast.' },
      { name: 'Steering wheel', hue: 'blue', of: ['steering'], at: [-0.8, 0.55, 0.02], tells: 'It turns the front wheels.' },
      { name: 'Fuel', hue: 'cyan', of: ['fuel'], at: [0.5, 0.36, 0.18], tells: 'It burns to make the engine go.' },
      { name: 'Engine', hue: 'amber', of: ['engine'], at: [0.95, 0.38, 0.18], tells: 'It makes the power to go fast.' },
      { name: 'Gears', hue: 'purple', of: ['gears'], at: [1.32, 0.42, 0.15], put: [84, 98], tells: 'They change how fast it goes.' },
      { name: 'Axle', hue: 'orange', of: ['axle'], at: [1.45, 0.42, 0.45], tells: 'It turns the back wheels.' },
    ],
  },
};
