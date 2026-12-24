/** Jupiter. */
import { rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { globe, onGlobe } from '../../kit/everyday.mjs';
import { Laid, facing, ellipse } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0, side: 0 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.5, o = { tilt: -8 }, C = { cream: linear('#e6d3b0'), pale: linear('#d8b98a'), rust: linear('#a8622f'), brown: linear('#8a5230') };
  const bands = [[-90, C.brown], [-62, C.pale], [-46, C.rust], [-38, C.cream], [-24, C.rust], [-9, C.cream], [7, C.brown], [20, C.cream], [31, C.rust], [38, C.pale], [55, C.brown], [90, C.brown]];
  m.part('planet', () => globe(m, R, '#d8b98a', (lon, lat) => { const q = lat + 1.6 * Math.sin(rad(lon * 6)) + 0.8 * Math.sin(rad(lon * 13 + 40)); let i = bands.length - 1; while (i > 0 && bands[i][0] > q) i--; const nx = bands[Math.min(i + 1, bands.length - 1)]; return mix(bands[i][1], nx[1], Math.max(0, 1 - (nx[0] - q) / 3)); }, { ...o, n: 96, rows: 90, gloss: 0.12 }));
  m.part('spot', () => { const E = (a, b, mat, lift) => onGlobe(m, R, ellipse(24, -23, a, b, 40), mat, { ...o, lift }); E(17, 9.5, paint('#ecd9b8', 0.1), 1.004); E(13.5, 7, paint('#b8401f', 0.12), 1.007); E(7, 3.2, paint('#d2623a', 0.12), 1.01); });
  return m;
}
