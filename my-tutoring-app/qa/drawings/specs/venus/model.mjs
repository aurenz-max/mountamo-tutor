/** Venus. */
import { rad } from '../../kit/solids.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { globe } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0, side: 0 }), ground = false;

export function build() {
  const m = new Laid();
  m.part('planet', () => globe(m, 1.5, '#d9a850', (lon, lat) => { const x = lon + 14 * Math.sin(rad(lat * 3)), y = lat + Math.abs(lon) * 0.35, q = Math.sin(rad(x * 3.1 + 30)) * Math.sin(rad(y * 4.3)) + 0.6 * Math.sin(rad(x * 6.7 - y * 5 + 50)) * Math.sin(rad(y * 8 + x * 2)) + 0.35 * Math.sin(rad(x * 13 + y * 9)); return mix(linear('#a85f1e'), linear('#f0d79a'), 0.55 + 0.42 * q); }, { n: 120, rows: 80, tilt: 18, gloss: 0.12 }));
  return m;
}
