/** Tyrannosaurus rex walking to the left, with its back level and its tail held off the ground. One unit is about 4.5 m. */
import { Body, frame } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, loop, mix } from '../../kit/legs.mjs';

const DOWN = 0.6, STRIDE = 0.78;
const lift = loop([[0, 0], [0.6, 0], [0.7, 0.09], [0.82, 0.17], [0.93, 0.07]]), lean = loop([[0, 52], [0.3, 62], [0.52, 88], [0.62, 112], [0.76, 96], [0.9, 48]]), curl = loop([[0, 0], [0.45, 0], [0.62, 0.75], [0.76, 0.6], [0.92, 0]]);
function leg(b, t, s, dy, roll) {
  t = ((t % 1) + 1) % 1;
  const k = (t - DOWN) / (1 - DOWN), x = 0.06 + (t < DOWN ? mix(-STRIDE / 2, STRIDE / 2, t / DOWN) : mix(STRIDE / 2, -STRIDE / 2, ease(k) * 0.75 + k * 0.25)), up = Math.max(0, lift(t)), a = (lean(t) * Math.PI) / 180, c = Math.max(0, curl(t)), z = s * 0.17;
  const foot = [x, 0.06 + up], ankle = [foot[0] + 0.3 * Math.cos(a), foot[1] + 0.3 * Math.sin(a)], hip = [0.17, 0.98 + dy + s * roll], knee = joint(hip, ankle, 0.42, 0.42, -1);
  b.tube('thigh', [[hip[0] + 0.02, hip[1] + 0.02, s * 0.14, 0.22, 0.12], [mix(hip[0], knee[0], 0.5) + 0.02, mix(hip[1], knee[1], 0.5), s * 0.18, 0.18, 0.105], [knee[0] + 0.01, knee[1], s * 0.185, 0.1, 0.075]], { k: 0.08, steps: 7 });
  b.tube('shin', [[knee[0], knee[1], s * 0.185, 0.095, 0.072], [mix(knee[0], ankle[0], 0.3) + 0.025, mix(knee[1], ankle[1], 0.3) + 0.01, s * 0.18, 0.09, 0.066], [mix(knee[0], ankle[0], 0.72), mix(knee[1], ankle[1], 0.72), z, 0.05, 0.044], [ankle[0], ankle[1], z, 0.05, 0.048]], { k: 0.05, steps: 6 });
  b.tube('shin', [[ankle[0], ankle[1], z, 0.05, 0.048], [mix(ankle[0], foot[0], 0.5), mix(ankle[1], foot[1], 0.5), z, 0.042, 0.05], [foot[0], foot[1], z, 0.05, 0.066]], { k: 0.03, steps: 5 });
  for (const [f, l] of [[-0.5, 0.2], [0, 0.25], [0.5, 0.2]]) { // three big toes, which curl as the foot swings
    const P = (q, h) => { const d = l * q; return [foot[0] - d * Math.cos(f) * Math.cos(c * 1.1), Math.max(0.022, foot[1] - 0.022 + h - d * Math.sin(c * 1.1) - 0.02 * q), z + s * d * Math.sin(f) * (1 - 0.4 * c)]; };
    b.tube('foot', [[...P(0, 0), 0.042, 0.042], [...P(0.5, 0.005), 0.036, 0.036], [...P(0.9, 0), 0.028, 0.028]], { k: 0.022, steps: 5 });
    b.tube('claw', [[...P(0.95, 0.004), 0.021, 0.018], [...P(1.15, -0.002), 0.012, 0.011], [...P(1.28, -0.02), 0.003, 0.003]], { k: 0.006 });
  }
  b.tube('foot', [[foot[0] + 0.03, foot[1] + 0.05, z - s * 0.03, 0.02, 0.02], [foot[0] + 0.07, foot[1] + 0.015, z - s * 0.05, 0.01, 0.01]], { k: 0.015 });
}

export function build(t = 0) {
  const b = new Body(), dy = 0.022 * Math.cos(2 * TAU * (t - 0.3)), roll = 0.012 * Math.sin(TAU * t), nod = 0.02 * Math.cos(2 * TAU * (t - 0.42)), w = (q) => 0.2 * q * q * Math.sin(TAU * t - 1.7 * q), Y = (l) => l.map((p) => [p[0], p[1] + dy, ...p.slice(2)]);
  b.dy = dy;
  b.tube('trunk', Y([[-0.62, 1.16, 0, 0.17, 0.12], [-0.5, 1.07, 0, 0.235, 0.165], [-0.28, 1.0, 0, 0.275, 0.21], [0.0, 1.0, 0, 0.275, 0.225], [0.22, 1.04, 0, 0.245, 0.19], [0.45, 1.05, w(0.12), 0.19, 0.145], [0.75, 1.03, w(0.35), 0.13, 0.105], [1.1, 1.0, w(0.6), 0.08, 0.068], [1.42, 1.0, w(0.82), 0.045, 0.04], [1.7, 1.03, w(1), 0.012, 0.012]]), { k: 0.07, steps: 10 });
  b.tube('neck', [[-0.48, 1.12 + dy, 0, 0.21, 0.145], [-0.64, 1.29 + dy, 0, 0.165, 0.12], [-0.77, 1.43 + dy + nod * 0.6, 0, 0.14, 0.115]], { k: 0.09, steps: 9 });
  // The head: a deep, narrow snout and a wide back of the skull. The jaws part a little.
  const H = frame([-0.8, 1.47 + dy + nod, 0], -5 + nod * 120), open = 13 + 4 * Math.sin(TAU * t), J = frame(H(0.05, -0.075), -5 + nod * 120 - open), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...q });
  T('head', [[-0.04, 0.02, 0, 0.12, 0.13], [0.08, 0.03, 0, 0.128, 0.145], [0.2, 0.012, 0, 0.112, 0.1], [0.36, -0.005, 0, 0.096, 0.08], [0.5, -0.02, 0, 0.076, 0.066], [0.56, -0.032, 0, 0.05, 0.05]], { steps: 7 });
  b.tube('jaw', [[0.0, -0.01, 0, 0.07, 0.1], [0.15, -0.02, 0, 0.062, 0.085], [0.34, -0.018, 0, 0.046, 0.066], [0.48, -0.004, 0, 0.034, 0.05]].map(([f, u, z, r, w]) => [...J(f, u, z), r, w]), { k: 0.012, steps: 6 });
  b.tube('tongue', [[0.06, 0.035, 0, 0.02, 0.05], [0.38, 0.03, 0, 0.012, 0.035]].map(([f, u, z, r, w]) => [...J(f, u, z), r, w]), { k: 0.01 });
  for (const s of [1, -1]) {
    T('head', [[0.13, 0.115, s * 0.095, 0.028, 0.026], [0.2, 0.105, s * 0.078, 0.022, 0.022]], { k: 0.035 }); // ridge over the eye
    T('head', [[0.0, -0.05, s * 0.09, 0.075, 0.05]], { k: 0.05 }); // jaw muscle
    T('head', [[0.3, 0.075, s * 0.045, 0.022, 0.02], [0.44, 0.045, s * 0.035, 0.017, 0.016]], { k: 0.03 });
    b.eye('eye', b.outside(H(0.155, 0.068, s * 0.07), [-0.45, 0.05, s * 0.88], -0.013), 0.0245);
    T('nostril', [[0.52, 0.015, s * 0.045, 0.013, 0.012]], { k: 0.006, cut: true });
    for (let i = 0; i < 11; i++) { const q = i / 10, f = 0.17 + 0.37 * q, side = mix(0.088, 0.034, q ** 1.6), l = 0.05 * (0.75 + 0.35 * Math.sin(i * 2.1 + 1)) * (1 - 0.25 * q), at = H(f, -0.082 + 0.016 * q, s * side); b.lock('tooth', [at, H(f - 0.003, -0.082 + 0.016 * q - l * 0.55, s * (side + 0.002)), H(f - 0.013, -0.082 + 0.016 * q - l, s * (side - 0.002))], 0.0125, { flat: 0.8, n: 6, root: 1, tip: 0.08 }); }
    for (let i = 0; i < 10; i++) { const q = i / 9, f = 0.14 + 0.33 * q, side = mix(0.075, 0.03, q ** 1.6), l = 0.034 * (0.8 + 0.3 * Math.sin(i * 2.7)); b.lock('tooth', [J(f, 0.022 + 0.008 * q, s * side), J(f - 0.004, 0.022 + l * 0.6, s * side), J(f - 0.01, 0.024 + l, s * (side - 0.003))], 0.0105, { flat: 0.8, n: 6, root: 1, tip: 0.1 }); }
    // Tiny arms with two fingers.
    const g = 0.02 * Math.sin(TAU * t + s), sh = [-0.47, 0.96 + dy, s * 0.14], el = [-0.42, 0.83 + dy, s * 0.185], wr = [-0.53, 0.77 + dy + g, s * 0.175];
    b.tube('arm', [[...sh, 0.055, 0.045], [...el, 0.034, 0.03]], { k: 0.04 }); b.tube('arm', [[...el, 0.031, 0.028], [...wr, 0.023, 0.022]], { k: 0.02 });
    for (const d of [0.012, -0.012]) { const e = [wr[0] - 0.05, wr[1] - 0.03 - d, wr[2] + d * 0.8]; b.tube('arm', [[...wr, 0.015, 0.014], [...e, 0.0115, 0.0115]], { k: 0.01 }); b.tube('claw', [[...e, 0.01, 0.009], [e[0] - 0.026, e[1] - 0.026, e[2], 0.002, 0.002]], { k: 0.004 }); }
    leg(b, t - (s > 0 ? 0 : 0.5), s, dy, roll);
  }
  return b;
}

export const mats = { skin: { color: '#5c5438', gloss: 0.3 }, tooth: { color: '#cfc4a6', gloss: 0.5 }, mouth: { color: '#6b2a28', gloss: 0.55 }, claw: { color: '#26211d', gloss: 0.5 }, eye: { color: '#b07a18', gloss: 0.95 }, pupil: { color: '#0b0908', gloss: 0.95 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'tooth' || name === 'claw') return name;
  if (name === 'tongue') return 'mouth';
  if (name === 'nostril') return ['pupil', 1];
  if (name === 'eye') { const e = body.eyes.reduce((a, c) => (Math.abs(c.at[2] - p[2]) < Math.abs(a.at[2] - p[2]) ? c : a)); return Math.abs(p[0] - e.at[0] + 0.004) < 0.006 ? 'pupil' : Math.hypot(p[0] - e.at[0], p[1] - e.at[1]) > e.r * 0.86 ? 'pupil' : 'eye'; }
  if (name === 'trunk') up = -up; // this tube runs from chest to tail
  const x = p[0], y = p[1] - body.dy, q = [x * 58 + p[2] * 20, y * 58 + p[2] * 26], scale = 1 + 0.13 * Math.sin(q[0] + 1.2 * Math.sin(q[1] * 0.5)) * Math.sin(q[1] + 1.2 * Math.sin(q[0] * 0.5));
  const back = name === 'trunk' || name === 'neck', dark = back ? ease(clamp((Math.sin(x * 21 + 1.3 * Math.sin(y * 7)) - 0.1) / 0.6)) * ease(clamp((up - 0.05) / 0.5)) : /thigh/.test(name) ? 0.7 * ease(clamp((Math.sin(y * 27 + x * 9) - 0.25) / 0.5)) * ease(clamp((y - 0.7) / 0.15)) : 0;
  if (name === 'jaw' && up > 0.55 && Math.abs(side) < 0.8) return 'mouth';
  const pale = name === 'jaw' ? 1 : back ? ease(clamp((-0.25 + 0.05 * Math.sin(x * 40) - up) / 0.4)) : 0; // the belly is the same skin, paler
  return ['skin', scale * mix((1.12 - 0.5 * dark) * (name === 'head' ? 1.05 - 0.25 * ease(clamp((up - 0.6) / 0.4)) : 1), 1.62, pale)];
}
export const creature = { view: { from: [-5.6, 1.9, 7.4], to: [0.14, 0.8, 0], fov: 19.5, size: 1000 }, motion: { seconds: 1.5, frames: 22 }, still: 0.28, step: 0.055, fill: 0.24, build, mats, paint, base: 'skin', cell: 0.0098 };
export { views } from './views.mjs';
