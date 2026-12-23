// Makes the painted places canvases stand in (`Art`, in service/gen-display/artSource.ts) usable by the primitives, so
// both draw from one source. Free. Run it after changing artSource.ts:  node scripts/place-art.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { placeArtModule } from './place-art-module.mjs';

const lumina = resolve(import.meta.dirname, '../src/components/lumina');
const file = readFileSync(resolve(lumina, 'service/gen-display/artSource.ts'), 'utf8');
const source = file.match(/ART_SOURCE = String\.raw`([\s\S]*?)`;/)[1];
writeFileSync(resolve(lumina, 'things/placeArt.js'), placeArtModule(source));
