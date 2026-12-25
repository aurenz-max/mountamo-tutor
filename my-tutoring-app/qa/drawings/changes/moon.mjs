/**
 * The Moon's shape through one month, as we see it from the northern half of the Earth: the light comes in from the right.
 * The whole Moon is the library's drawing. Its night side is drawn over it, in 24 steps a second.
 */
import { camera, drawSvg } from '../kit/svg.mjs';
import { build, view } from '../specs/full-moon/model.mjs';

const SECONDS = 12, STEPS = 288, MONTHS = 1.1, R = 1.5;

export function draw() {
  const cam = camera(view), { svg, width, height } = drawSvg(build(), cam, { ground: false, night: true });
  const far = Math.hypot(...view.from.map((v, i) => v - view.to[i])), r = cam.scale(view.to) * R / Math.sqrt(1 - (R / far) ** 2), n = (v) => +v.toFixed(1);
  // One edge of the night side is the rim of the Moon, the other is half an ellipse that swings across.
  const night = (p, soft) => {
    const wax = p < 0.5, edge = Math.cos(2 * Math.PI * p) * (wax ? 1 : -1) * r + (wax ? -soft : soft), q = r + 9;
    return `M0 ${n(-q)}A${n(q)} ${n(q)} 0 0 ${wax ? 0 : 1} 0 ${n(q)}A${n(Math.min(q, Math.abs(edge) * (q / r)))} ${n(q)} 0 0 ${edge > 0 ? 0 : 1} 0 ${n(-q)}z`;
  };
  const frames = Array.from({ length: STEPS }, (_, i) => { const p = ((i / (STEPS - 1)) * MONTHS) % 1; return `<g id="s${i}">${[9, 3, -3, -9].map(soft => `<path d="${night(p, soft)}"/>`).join('')}</g>`; });
  const at = (i) => +((i / STEPS) * 100).toFixed(3), last = STEPS - 1;
  // One rule serves every step: each shows for its share of the time, and starts later than the one before.
  const css = `@keyframes s{0%{visibility:visible}${at(1)}%,100%{visibility:hidden}}@keyframes e{0%,100%{visibility:visible}}#night g{visibility:hidden;animation:s ${SECONDS}s step-end}#night #s${last}{animation:e ${SECONDS}s step-end forwards}${frames.map((_, i) => `#night #s${i}{animation-delay:${+((i / STEPS) * SECONDS).toFixed(3)}s}`).join('')}`;
  const body = svg.replace('</svg>', `<style>${css}</style><g id="night" fill="#0b1224" fill-opacity=".5">${frames.join('')}</g></svg>`);
  return { svg: body, width, height };
}
export const motion = { seconds: SECONDS };
/** What the lesson says: the whole change, and each step from its share of the time on. */
export const says = "The Moon seems to change its shape, and it takes about a month.";
export const steps = [
  [0, "New moon: the side we see is dark."],
  [0.04, "Crescent: a thin curve of light."],
  [0.2, "First quarter: half of it is lit."],
  [0.255, "Gibbous: more than half is lit."],
  [0.425, "Full moon: all of the side we see is lit."],
  [0.485, "Gibbous again: the light gets smaller."],
  [0.655, "Last quarter: the other half is lit."],
  [0.71, "Crescent: only a thin curve is left."],
  [0.87, "New moon again, about a month later."],
  [0.95, "And it starts over."],
];
