/** A red kangaroo hopping to the left. Its tail swings down as its legs swing forward. About life size, 1.5 m tall. */
import { Body, frame, hair } from '../../kit/flesh.mjs';
import { TAU, clamp, ease, joint, loop, mix } from '../../kit/legs.mjs';

// Where the ball of the foot is, how far the heel is lifted, how high the hips are, how far the body leans, and where the tail is.
const bx = loop([[0, -0.2], [0.2, -0.04], [0.37, 0.13], [0.48, 0.3], [0.62, 0.24], [0.76, 0.0], [0.9, -0.2]]), by = loop([[0, 0], [0.2, 0], [0.36, 0.0], [0.46, 0.14], [0.6, 0.34], [0.76, 0.33], [0.9, 0.12]]), tilt = loop([[0, 2], [0.18, 8], [0.36, 60], [0.48, 84], [0.62, 66], [0.78, 22], [0.92, -2]]);
const rise = loop([[0, -0.0], [0.16, -0.06], [0.36, 0.05], [0.56, 0.27], [0.7, 0.29], [0.88, 0.1]]), lean = loop([[0, 2], [0.18, 7], [0.4, 9], [0.62, 1], [0.85, -3]]), swing = loop([[0, 0.12], [0.2, 0.22], [0.4, 0.1], [0.6, -0.13], [0.8, -0.08]]);
export function build(t = 0) {
  const b = new Body(), up = rise(t), hip0 = [0.12, 0.62 + up], F = frame([...hip0, 0], 0), a = (-lean(t) * Math.PI) / 180, R = (x, y, z = 0) => { const dx = x - 0.12, dy = y - 0.62; return [hip0[0] + dx * Math.cos(a) - dy * Math.sin(-a) * -1 * -1, hip0[1] + dy * Math.cos(a) + dx * Math.sin(-a) * -1, z]; }, P = (x, y, z, r, w) => [...R(x, y, z), r, w];
  b.tube('body', [P(0.24, 0.56, 0, 0.17, 0.15), P(0.12, 0.63, 0, 0.24, 0.205), P(-0.04, 0.78, 0, 0.215, 0.19), P(-0.17, 0.96, 0, 0.17, 0.155), P(-0.25, 1.1, 0, 0.125, 0.115)], { k: 0.07, steps: 9 });
  b.tube('neck', [P(-0.24, 1.08, 0, 0.125, 0.11), P(-0.31, 1.22, 0, 0.088, 0.078), P(-0.35, 1.33, 0, 0.074, 0.068)], { k: 0.07, steps: 7 });
  const H = frame(R(-0.375, 1.41), -(17 + lean(t) * 0.3)), T = (name, st, q) => b.tube(name, st.map(([f, u, z, r, w]) => [...H(f, u, z), r, w]), { k: 0.03, ...q });
  T('head', [[-0.03, -0.01, 0, 0.082, 0.08], [0.05, 0.0, 0, 0.09, 0.086], [0.13, -0.018, 0, 0.07, 0.062], [0.22, -0.034, 0, 0.05, 0.045], [0.285, -0.042, 0, 0.04, 0.038]], { steps: 7 });
  T('head', [[0.05, -0.06, 0, 0.045, 0.055], [0.2, -0.072, 0, 0.028, 0.033], [0.27, -0.072, 0, 0.022, 0.026]], { k: 0.025 });
  T('nose', [[0.312, -0.026, 0, 0.018, 0.024]], { k: 0.01 });
  for (const s of [1, -1]) {
    b.eye('eye', b.outside(H(0.09, 0.022, s * 0.04), [-0.2, 0.1, s * 0.97], -0.011), 0.0215);
    T('lip', [[0.16, -0.063, s * 0.046, 0.003, 0.01], [0.3, -0.056, s * 0.018, 0.003, 0.01]], { k: 0.004, cut: true });
    const lag = 0.05 * Math.sin(TAU * t - 1), E = frame(H(-0.025, 0.06, s * 0.04), 97 + lag * 160);
    b.loft('ear', Array.from({ length: 14 }, (_, i) => { const q = i / 13, w = 0.052 * Math.sin(Math.PI * (0.13 + 0.84 * q ** 0.9)) ** 0.75 + 0.002; return Array.from({ length: 18 }, (_, j) => { const g = (j / 18) * TAU, x = Math.sin(g), c = Math.cos(g), deep = w * 0.5 * (c > 0 ? -0.5 * c : c); return E(0.235 * q, -deep * 0.6 + x * w * 0.76, s * (0.01 + 0.05 * q + deep * 0.8 + x * w * 0.45)); }); }));
    // Short arms, held up in front.
    const g = 0.02 * Math.sin(TAU * t + 0.5), sh = R(-0.2, 1.03), el = R(-0.225 + g, 0.83), wr = R(-0.37 + g, 0.76 - g);
    b.tube('arm', [[...sh.slice(0, 2), s * 0.12, 0.085, 0.055], [mix(sh[0], el[0], 0.6), mix(sh[1], el[1], 0.6), s * 0.15, 0.05, 0.042], [el[0], el[1], s * 0.155, 0.04, 0.036]], { k: 0.045, steps: 5 });
    b.tube('arm', [[el[0], el[1], s * 0.155, 0.04, 0.036], [mix(el[0], wr[0], 0.5), mix(el[1], wr[1], 0.5), s * 0.145, 0.034, 0.031], [wr[0], wr[1], s * 0.13, 0.025, 0.024]], { k: 0.025 });
    for (let i = 0; i < 4; i++) { const z = s * 0.13 + (i - 1.5) * 0.017, e = [wr[0] - 0.05, wr[1] - 0.03 - 0.004 * i]; b.tube('hand', [[wr[0], wr[1], s * 0.13 + (i - 1.5) * 0.011, 0.018, 0.0135], [...e, z, 0.0115, 0.0105]], { k: 0.01 }); b.tube('claw', [[...e, z, 0.0085, 0.0075], [e[0] - 0.026, e[1] - 0.022, z, 0.002, 0.002]], { k: 0.004 }); }
    // A huge thigh, a long shin, and a very long foot.
    const k = (tilt(t) * Math.PI) / 180, ball = [bx(t), 0.035 + Math.max(0, by(t))], heel = [ball[0] + 0.33 * Math.cos(k), ball[1] + 0.33 * Math.sin(k) + 0.012], hip = R(0.13, 0.63), knee = joint(hip, heel, 0.37, 0.46, -1), z = s * 0.165;
    b.tube('thigh', [[hip[0] + 0.03, hip[1] + 0.0, s * 0.13, 0.21, 0.115], [mix(hip[0], knee[0], 0.55) + 0.01, mix(hip[1], knee[1], 0.55), s * 0.18, 0.165, 0.1], [knee[0] + 0.015, knee[1], z, 0.085, 0.07]], { k: 0.07, steps: 7 });
    b.tube('shin', [[knee[0], knee[1], z, 0.08, 0.066], [mix(knee[0], heel[0], 0.3) + 0.012, mix(knee[1], heel[1], 0.3), z, 0.072, 0.056], [mix(knee[0], heel[0], 0.7), mix(knee[1], heel[1], 0.7), z, 0.042, 0.036], [heel[0], heel[1], z, 0.038, 0.036]], { k: 0.045, steps: 6 });
    b.tube('foot', [[heel[0], heel[1], z, 0.038, 0.036], [mix(heel[0], ball[0], 0.5), mix(heel[1], ball[1], 0.5), z, 0.03, 0.036], [ball[0], ball[1], z, 0.032, 0.042]], { k: 0.025, steps: 6 });
    const c = k * 0.35, toe = (l, w) => [ball[0] - l * Math.cos(c), Math.max(0.018, ball[1] - 0.01 - l * Math.sin(c)), z + s * w];
    b.tube('foot', [[ball[0], ball[1], z, 0.03, 0.034], [...toe(0.13, 0), 0.024, 0.026]], { k: 0.02 }); b.tube('foot', [[ball[0] + 0.02, ball[1], z + s * 0.02, 0.022, 0.02], [...toe(0.07, 0.042), 0.016, 0.016]], { k: 0.015 });
    b.tube('claw', [[...toe(0.135, 0), 0.016, 0.013], [...toe(0.195, 0), 0.004, 0.004]], { k: 0.005 }); b.tube('claw', [[...toe(0.072, 0.042), 0.011, 0.009], [...toe(0.112, 0.045), 0.003, 0.003]], { k: 0.004 });
  }
  const h = swing(t), low = Math.max(0, up), tl = [[0.24, 0.56, 0.14], [0.42, 0.45, 0.115], [0.62, 0.34, 0.085], [0.84, 0.25, 0.064], [1.07, 0.19, 0.047], [1.28, 0.17, 0.032], [1.42, 0.18, 0.014]].map(([x, y, r], i) => { const q = i / 6; return [x + hip0[0] - 0.12 - 0.05 * low * q, Math.max(r + 0.004, y + up + (h - 0.12) * q * 0.9 + (q > 0.5 ? 0.04 * Math.sin(TAU * t - 3) * (q - 0.5) : 0)), 0, r, r * 0.92]; });
  b.tube('tail', tl, { k: 0.08, steps: 8 });
  return b;
}

export const mats = { coat: { color: '#8a5535', gloss: 0.18 }, nose: { color: '#1b1514', gloss: 0.6 }, eye: { color: '#100906', gloss: 0.97 }, claw: { color: '#241e1c', gloss: 0.5 } };
export function paint(name, u, up, side, p, body) {
  if (name === 'eye' || name === 'nose' || name === 'claw') return name;
  if (name === 'lip') return ['nose', 0.8];
  const h = 1 + 0.085 * hair(p[1] * 0.9 + 0.4 * p[0], p[0] * 0.9 - 0.3 * p[1] + 0.4 * p[2]);
  if (name === 'ear') return ['coat', up > 0.3 && u > 0.05 && u < 0.9 ? 1.55 : 0.8];
  if (name === 'hand') return ['coat', 0.45];
  if (name === 'foot') return ['coat', h * (0.95 - 0.35 * u)];
  if (name === 'head') { const e = Math.min(...body.eyes.map((q) => Math.hypot(p[0] - q.at[0], p[1] - q.at[1]))); return ['coat', h * (1 + 0.55 * ease(clamp((-up - 0.15) / 0.4)) - 0.25 * ease(clamp((0.04 - e) / 0.02)))]; }
  // A pale front, from the throat down to the belly.
  if (name === 'body' || name === 'neck') return ['coat', h * (1 + 0.85 * ease(clamp((-up - 0.05) / 0.5)))];
  return ['coat', h * (name === 'tail' ? 1.05 - 0.25 * u : name === 'arm' ? 1.1 : 1)];
}
export const creature = { view: { from: [-4.8, 1.7, 7.8], to: [0.3, 0.86, 0], fov: 13.6, size: 1000 }, motion: { seconds: 0.95, frames: 22 }, still: 0.05, step: 0.055, fill: 0.22, build, mats, paint, base: 'coat', cell: 0.0092 };
export { views } from './views.mjs';
