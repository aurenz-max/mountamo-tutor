/** The Moon when all of its near side is lit. */
import { rad } from '../../kit/solids.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { globe, onGlobe } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0, side: 0 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.5, C = (lon, lat, r, mat, lift) => onGlobe(m, R, Array.from({ length: 30 }, (_, i) => { const a = (i / 30) * 2 * Math.PI, q = r * (1 + 0.05 * Math.sin(3 * a + lon)); return [lon + (q * Math.cos(a)) / Math.cos(rad(lat)), lat + q * Math.sin(a)]; }), mat, { lift });
  // The seas of old lava are soft grey stains.
  const seas = [[-28, 33, 19], [-48, 12, 17], [-20, -16, 13], [18, 28, 13], [31, 11, 13], [44, -5, 11], [54, 18, 8], [-8, 56, 10]];
  m.part('moon', () => globe(m, R, '#d6d0ba', (lon, lat) => { const w = 4 * Math.sin(rad(lon * 9 + lat * 4)) + 3 * Math.sin(rad(lat * 11)); let d = 0; for (const [x, y, r] of seas) d = Math.max(d, 1 - Math.hypot((lon - x + w) * Math.cos(rad(lat)), lat - y + w * 0.6) / r); return mix(linear('#dcd7c4'), linear('#85816f'), Math.min(0.85, Math.max(0, d * 2.4)) + 0.1 * Math.sin(rad(lon * 6)) * Math.sin(rad(lat * 7 + lon))); }, { n: 110, rows: 72, glow: 0.2, gloss: 0.05 }));
  m.part('craters', () => { for (const [x, y, r] of [[-10, -43, 9], [12, -30, 6], [-20, 8, 5], [-52, -22, 6], [30, -42, 6], [2, 52, 5], [4, 2, 4], [40, 42, 5], [-38, -45, 5], [55, -28, 5], [20, -8, 3.5], [-62, 30, 4]]) { C(x, y, r * 0.8, { color: '#efebdc', gloss: 0.05, glow: 0.25 }, 1.004); C(x - 0.3, y + 0.4, r * 0.64, { color: '#a19c89', gloss: 0.05, glow: 0.12 }, 1.007); } });
  return m;
}
