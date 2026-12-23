import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { ART_SOURCE } from '../service/gen-display/artSource';
import { placeArtModule } from '../../../../scripts/place-art-module.mjs';

it('primitives stand in the same painted places as the canvases', () => {
  const file = readFileSync(join(process.cwd(), 'src/components/lumina/things/placeArt.js'), 'utf8').replaceAll('\r\n', '\n');
  expect(file === placeArtModule(ART_SOURCE.replaceAll('\r\n', '\n')), 'artSource.ts changed: run node scripts/place-art.mjs').toBe(true);
});
