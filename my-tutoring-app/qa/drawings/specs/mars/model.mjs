/** Mars. */
import { at, rad } from '../../kit/solids.mjs';
import { paint } from '../../kit/materials.mjs';
import { linear, mix } from '../../kit/shapes.mjs';
import { globe, onGlobe } from '../../kit/everyday.mjs';
import { Laid, facing } from '../../kit/laid.mjs';

export const view = facing(0, { up: 0, side: 0 }), ground = false;

export function build() {
  const m = new Laid(), R = 1.5, o = { tilt: -14 }, C = (lon, lat, r, mat, lift) => onGlobe(m, R, Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * 2 * Math.PI; return [lon + (r * Math.cos(q)) / Math.cos(rad(lat)), lat + r * Math.sin(q)]; }), mat, { ...o, lift });
  // The dark plains are soft stains in the dust.
  const stains = [[-30, -20, 26, 8], [-5, -26, 22, 9], [35, -14, 18, 8], [8, 26, 20, 6], [30, 32, 12, 6], [-55, 20, 12, 7]], base = linear('#c9683a'), deep = linear('#6e2c16'), pale = linear('#d98a58');
    m.part('planet', () => globe(m, R, '#bd5a2c', (lon, lat) => { const w = 5 * Math.sin(rad(lon * 7)) + 4 * Math.sin(rad(lat * 9 + lon * 3)); if (Math.sin(rad(lat)) * 0.87 + Math.cos(rad(lat)) * 0.5 * Math.cos(rad(lon)) > 0.94 + 0.008 * Math.sin(rad(lon * 7))) return linear('#eef2f5'); // the ice at its north pole
  let d = 0; for (const [x, y, a, b] of stains) d = Math.max(d, 1 - Math.hypot((lon - x + w) / a, (lat - y + w * 0.5) / b)); return mix(mix(base, pale, 0.4 + 0.4 * Math.sin(rad(lon * 3 + lat * 4))), deep, Math.min(1, Math.max(0, d * 2.2))); }, { tilt: -14, n: 110, rows: 72, gloss: 0.08 }));
    m.part('craters', () => { for (const [x, y, r] of [[-48, 2, 7], [-36, 12, 4], [-34, 36, 4], [48, 14, 4.5], [18, -46, 5], [10, 4, 5], [-38, -48, 4], [58, -30, 4]]) { C(x, y, r, paint('#e0a070', 0.08), 1.004); C(x, y + 0.4, r * 0.76, paint('#8a4426', 0.05), 1.007); } });
  return m;
}
