/** Saturn. */
import { at, turnX, rad } from '../../kit/solids.mjs';
import { mesh, linear, mix } from '../../kit/shapes.mjs';
import { globe } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 2, side: 0 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.05, T = [[1.32, 1.52, '#8f7a58'], [1.54, 1.88, '#d9c08c'], [1.94, 2.16, '#b89a68'], [2.18, 2.3, '#8f7a58']];
  const ring = (a0, a1) => T.forEach(([r0, r1, c]) => mesh(m, [r0, r1].map(r => Array.from({ length: 61 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / 60); return [r * Math.cos(a), 0, r * Math.sin(a)]; })), { mat: { color: c, gloss: 0.15, glow: 0.08 }, ring: false, noShadow: true }));
  m.move(at(0, 0, 0, 16).multiply(turnX(9)), () => {
    m.part('rings', () => ring(180, 360));
    m.part('planet', () => globe(m, R, '#d8b46c', (lon, lat) => mix(linear('#e6cc90'), linear('#b98742'), 0.5 + 0.5 * Math.sin(rad(lat * 9 + 30)) * Math.cos(rad(lat))), { n: 90, rows: 64 }));
    m.part('rings', () => ring(0, 180));
  });
  return m;
}
